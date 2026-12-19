# AWS deployment plan (region: ap-south-1, Mumbai)

| Piece | AWS service | Notes |
|---|---|---|
| Frontend (PWA) | S3 + CloudFront | `cd frontend && npm run build`, upload `dist/`, SPA fallback to `index.html` |
| Login | Cognito user pool | Phone number sign-in with SMS OTP. Set `COGNITO_USER_POOL_ID` and `COGNITO_CLIENT_ID`; demo mode turns off automatically |
| API | API Gateway (HTTP API) → ECS Fargate (or App Runner) running `backend/Dockerfile` | Rate limits also live in Express |
| ML inference | ECS Fargate running `ml-service/Dockerfile`, or a SageMaker real-time endpoint for the disease model | Backend calls it through `ML_SERVICE_URL` |
| Model training | SageMaker training job running `ml-service/training/train_disease.py` (GPU, e.g. ml.g5.xlarge) | Output artefacts to S3; containers download them at start |
| Leaf photos | S3 bucket (`S3_BUCKET`), private, SSE-S3, lifecycle rule to Glacier after 90 days | Upload via presigned URLs |
| AI assistant | Amazon Bedrock, Claude Opus 5.5 (`anthropic.claude-opus-5-5`) | Set `BEDROCK_ENABLED=true`; the task role needs Bedrock invoke permission |
| Database | MongoDB Atlas (AWS Mumbai region), VPC peering or PrivateLink | `MONGODB_URI` in Secrets Manager |
| Sensors | AWS IoT Core → rule → Lambda → `POST /api/irrigation/log` | Advisory only: nothing in the system switches a pump |
| Scheduled jobs | EventBridge + Lambda | Daily mandi price pull (data.gov.in), weather alerts |
| Secrets | Secrets Manager | Mongo URI, data.gov.in key. Never in the image |
| Logs and alarms | CloudWatch | Alarms on 5xx rate, ML latency, Bedrock errors |

## Minimum IAM for the backend task role
- `s3:PutObject`, `s3:GetObject` on `arn:aws:s3:::<bucket>/scans/*`
- `bedrock:InvokeModel`, `bedrock:InvokeModelWithResponseStream` on the Claude model
- `secretsmanager:GetSecretValue` on the app's secrets

## Before launch
- Agronomist / KVK review of every treatment text in `ml-service/inference/treatments.py` and `backend/src/data/knowledge.js`.
- Disease model accuracy measured on real field photos, not only PlantVillage.
- Licences for every photo on the landing page.
