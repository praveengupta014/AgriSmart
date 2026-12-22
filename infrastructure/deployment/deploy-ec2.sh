#!/usr/bin/env bash
# Runs ON the EC2 server after GitHub Actions has copied the new code there.
# Restarts the backend and the ML service, then checks both are healthy.
#
#   DEPLOY_MODE=docker  (default) docker compose with docker-compose.prod.yml
#   DEPLOY_MODE=pm2     node + uvicorn under pm2
#
# Usage: APP_DIR=~/AgriSmart DEPLOY_MODE=docker bash infrastructure/deployment/deploy-ec2.sh
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/AgriSmart}"
DEPLOY_MODE="${DEPLOY_MODE:-docker}"
BACKEND_PM2_NAME="${BACKEND_PM2_NAME:-agrismart-backend}"
ML_PM2_NAME="${ML_PM2_NAME:-agrismart-ml}"

cd "$APP_DIR"

if [ ! -f backend/.env ]; then
  echo "❌ $APP_DIR/backend/.env is missing. Create it on the server (see backend/.env.example)." >&2
  exit 1
fi

COMPOSE="docker compose -f infrastructure/deployment/docker-compose.prod.yml"

case "$DEPLOY_MODE" in
  docker)
    if ! grep -qs '^POSTGRES_PASSWORD=.' infrastructure/deployment/.env; then
      echo "❌ Set POSTGRES_PASSWORD in $APP_DIR/infrastructure/deployment/.env (see infrastructure/aws/CICD.md)." >&2
      exit 1
    fi
    echo "▶ Building and restarting containers"
    $COMPOSE up -d --build --remove-orphans
    docker image prune -f >/dev/null
    ;;
  pm2)
    echo "▶ ML service: installing requirements"
    (
      cd ml-service
      [ -d .venv ] || python3 -m venv .venv
      .venv/bin/pip install -q -r requirements.txt
    )
    pm2 restart "$ML_PM2_NAME" --update-env 2>/dev/null || \
      pm2 start "$APP_DIR/ml-service/.venv/bin/uvicorn" --name "$ML_PM2_NAME" \
        --cwd "$APP_DIR/ml-service" --interpreter none -- app:app --host 127.0.0.1 --port 8000

    echo "▶ Backend: installing packages"
    (cd backend && npm ci --omit=dev --no-audit --no-fund)
    pm2 restart "$BACKEND_PM2_NAME" --update-env 2>/dev/null || \
      pm2 start server.js --name "$BACKEND_PM2_NAME" --cwd "$APP_DIR/backend"
    pm2 save
    ;;
  *)
    echo "❌ Unknown DEPLOY_MODE '$DEPLOY_MODE' (use docker or pm2)" >&2
    exit 1
    ;;
esac

wait_for() {
  local name="$1" url="$2"
  for _ in $(seq 1 30); do
    if curl -fsS "$url" >/dev/null 2>&1; then echo "✅ $name healthy"; return 0; fi
    sleep 2
  done
  echo "❌ $name did not become healthy at $url" >&2
  return 1
}

wait_for "Backend" "http://localhost:4000/api/health"
if [ "$DEPLOY_MODE" = "pm2" ]; then
  wait_for "ML service" "http://localhost:8000/health"
fi

# Assistant knowledge base: index new or changed PDFs from ml-service/knowledge/sources.json.
# Unchanged documents are skipped, so this is quick. A failure here does not fail the deploy:
# the assistant falls back to its curated passages.
echo "▶ Updating the knowledge base (RAG)"
if [ "$DEPLOY_MODE" = "docker" ]; then
  $COMPOSE exec -T ml-service python -m rag.ingest || echo "⚠️  RAG ingest failed; the assistant uses curated passages until it succeeds"
elif [ -n "${DATABASE_URL:-}" ]; then
  (cd ml-service && .venv/bin/python -m rag.ingest) || echo "⚠️  RAG ingest failed"
else
  echo "   skipped: pm2 mode needs DATABASE_URL pointing at a Postgres with pgvector"
fi
echo "🚀 Deploy finished: $(date -u +%FT%TZ)"
