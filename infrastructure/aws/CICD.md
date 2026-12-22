# CI/CD setup (GitHub Actions → AWS)

The workflow in `.github/workflows/deploy.yml` runs on every push to `main`:

1. **Build and check:** builds the frontend, syntax-checks the backend and the ML service.
2. **Deploy frontend:** syncs `frontend/dist` to S3 and, if CloudFront is set, clears its cache. Runs only when `frontend/` changed.
3. **Deploy backend + ML:** copies `backend/` and `ml-service/` to EC2 over SSH, restarts both, and checks their health. Runs only when their code changed.
4. **Smoke test:** checks the live site and `/api/health` through API Gateway.

Pull requests run only step 1. Actions → CI/CD → **Run workflow** deploys everything.

GitHub logs in to AWS through **OIDC**: no AWS access keys are stored in GitHub. You do the steps below once.

## 1. Add GitHub as an identity provider in AWS

IAM → Identity providers → Add provider:

- Type: **OpenID Connect**
- Provider URL: `https://token.actions.githubusercontent.com`
- Audience: `sts.amazonaws.com`

## 2. Create the role GitHub will use

IAM → Roles → Create role → **Custom trust policy**, and paste this in:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:praveengupta014/AgriSmart:environment:production"
        }
      }
    }
  ]
}
```

Only the `production` environment of this repo can use the role.

Name it `agrismart-github-deploy`, then add this **inline policy**:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket"],
      "Resource": "arn:aws:s3:::<FRONTEND_BUCKET>"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"],
      "Resource": "arn:aws:s3:::<FRONTEND_BUCKET>/*"
    },
    {
      "Effect": "Allow",
      "Action": ["cloudfront:CreateInvalidation"],
      "Resource": "*"
    }
  ]
}
```

Copy the role ARN.

## 3. Add variables in GitHub

Repo → Settings → Environments → New environment → `production`.

Then, under Settings → Secrets and variables → Actions → **Variables**, add:

| Name | Value |
|---|---|
| `AWS_ROLE_ARN` | `arn:aws:iam::<ACCOUNT_ID>:role/agrismart-github-deploy` |
| `S3_BUCKET` | the frontend bucket name, without `s3://` |
| `CLOUDFRONT_DISTRIBUTION_ID` | optional: only if you use CloudFront |

## 4. EC2: backend + ML service

### On the server (once)

1. Install Docker with the compose plugin (Amazon Linux 2023):
   ```bash
   sudo dnf install -y docker rsync && sudo systemctl enable --now docker
   sudo usermod -aG docker $USER   # log out and back in after this
   sudo mkdir -p /usr/local/lib/docker/cli-plugins
   sudo curl -sSL https://github.com/docker/compose/releases/latest/download/docker-compose-linux-x86_64 \
     -o /usr/local/lib/docker/cli-plugins/docker-compose && sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
   ```
   `rsync` is required in either mode.
2. Create the app folder and the backend `.env` (CI never touches this file):
   ```bash
   mkdir -p ~/AgriSmart/backend && nano ~/AgriSmart/backend/.env
   ```
   Copy the values from `backend/.env.example`. Leave out `ML_SERVICE_URL`: in Docker mode the compose file sets it.
3. Set the database password for the knowledge base (Postgres + pgvector runs as a container next to the app):
   ```bash
   mkdir -p ~/AgriSmart/infrastructure/deployment
   echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" > ~/AgriSmart/infrastructure/deployment/.env
   ```
   CI never overwrites this file. Every deploy then indexes new or changed PDFs from `ml-service/knowledge/sources.json`. The first run takes about a minute.
4. **Stop the way the app runs today**, so that port 4000 is free (for example `pm2 delete all`, or `docker stop` on the old containers). Otherwise the new containers cannot start.

Already using pm2 and want to keep it? Set the GitHub variable `DEPLOY_MODE=pm2` and skip step 1. pm2 process names default to `agrismart-backend` and `agrismart-ml`. If yours are named differently, rename them with `pm2 delete` and let the first deploy create them.

**Instance size:** the stack uses about 0.8 GB of RAM: the ML service about 0.7 GB once the embedding model is loaded, plus Postgres and the backend. Use at least a **t3.small** (2 GB). A t3.micro (1 GB) will run out of memory.

### Security group

GitHub's servers connect over SSH, so port **22** must accept connections from the internet (`0.0.0.0/0`). Key-only login keeps that safe: password login is off by default on EC2. Port 4000 should be open only to API Gateway, not to everyone. The ML service is not exposed outside the server.

### GitHub secrets and variables (environment `production`)

| Kind | Name | Value |
|---|---|---|
| Secret | `EC2_HOST` | the EC2 public IP or DNS name (use an Elastic IP, so it does not change after a reboot) |
| Secret | `EC2_USER` | `ec2-user` (Amazon Linux) or `ubuntu` (Ubuntu) |
| Secret | `EC2_SSH_KEY` | the full contents of your `.pem` key file |
| Variable | `EC2_APP_DIR` | optional, default `~/AgriSmart` |
| Variable | `DEPLOY_MODE` | optional: `docker` (default) or `pm2` |

## 5. Test it

Push to `main`, or open Actions → CI/CD → Run workflow. All jobs should turn green.

> ⚠️ The deploy step runs `aws s3 sync --delete`. It deletes every file in the bucket that is not in the build. Use a bucket that holds **only the frontend**, never the one with leaf photos (`scans/`).
