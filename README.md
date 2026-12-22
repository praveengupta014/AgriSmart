# AgriSmart AI

Smart decisions. Healthy crops. Better farming.

A farming assistant for Indian farmers, usable in Hindi, English, Gujarati, Marathi, Punjabi and Rajasthani. It has six modules:

- **AI Crop Doctor:** take a leaf photo and get a likely disease with treatment steps. Photos are checked for quality first, and the app says "not sure" when it is not sure. A Grad-CAM heatmap shows which part of the leaf the model based its answer on.
- **Crop Recommendation:** soil nutrients plus climate give the top 3 crops with suitability scores. These are scores, not yield guarantees.
- **Weather Intelligence:** a 7-day forecast for the farm's location, with alerts for spraying, heat, frost and dry spells.
- **Smart Irrigation:** advice on whether to irrigate, how much and when. It is advisory only and never switches a pump.
- **Market Intelligence:** mandi prices, a 30-day trend, MSP, and nearby mandis compared.
- **AI Assistant:** chat or voice, answered from a curated knowledge base, with the sources shown.

## Structure

```
frontend/        React 19 + Vite + Tailwind v4 PWA
backend/         Node 22 + Express API (auth, farms, disease, crops, weather, irrigation, market, assistant)
ml-service/      Python FastAPI inference + training scripts
infrastructure/  docker-compose and the AWS deployment plan
```

## Run locally

You need Node 22+ and Python 3.9+.

```bash
# 1. Frontend: http://localhost:5173
cd frontend && npm install && npm run dev

# 2. Backend: http://localhost:4000
cd backend && npm install && cp .env.example .env && npm run dev

# 3. ML service: http://localhost:8000
cd ml-service && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && uvicorn app:app --port 8000 --reload
```

Each layer falls back to the one below it, so any part can be shown on its own:

| Running | What happens |
|---|---|
| Frontend only | Everything works on built-in demo data. Weather is live from Open-Meteo. |
| + Backend | Demo login, in-memory store, live weather. Market prices are live if `DATA_GOV_API_KEY` is set. |
| + ML service | Real crop and irrigation endpoints. The disease endpoint is a labelled demo until weights are trained. |
| + MongoDB / Cognito / S3 / Bedrock | Set the variables in `backend/.env`. |

Demo login: on `/login`, choose **Continue as demo farmer**.

## Training the models

```bash
cd ml-service && pip install -r requirements-train.txt
python training/train_crop.py      # needs datasets/Crop_recommendation.csv
python training/train_disease.py   # needs datasets/plantvillage/<class>/ + unknown/
python training/build_leaf_check.py  # run after every disease training: rejects non-leaf photos
```

See [ml-service/datasets/README.md](ml-service/datasets/README.md). Restart the ML service after training. `GET /health` shows which models are loaded.

## Claude on Amazon Bedrock (assistant)

In `backend/.env` set `BEDROCK_ENABLED=true`, `BEDROCK_REGION` and `BEDROCK_MODEL_ID=anthropic.claude-opus-5-5`. AWS credentials come from the standard chain (profile, env vars, or the task role). Answers are grounded in [backend/src/data/knowledge.js](backend/src/data/knowledge.js) and list their sources. When Bedrock is off, the assistant uses canned demo answers.

## Before a real launch

- An agronomist or KVK must review all treatment and advice text.
- Measure disease-model accuracy on real field photos.
- Get licences for the landing-page photos (`frontend/public/images`).

AWS deployment: [infrastructure/aws/README.md](infrastructure/aws/README.md).
