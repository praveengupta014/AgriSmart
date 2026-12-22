# AgriSmart AI

Smart decisions. Healthy crops. Better farming.

A farming assistant for Indian farmers, usable in Hindi, English, Gujarati, Marathi, Punjabi and Rajasthani. It has six modules:

- **AI Crop Doctor:** take a leaf photo and get a likely disease with treatment steps. Photos are checked for quality first, and the app says "not sure" when it is not sure. A Grad-CAM heatmap shows which part of the leaf the model based its answer on.
- **Crop Recommendation:** soil nutrients plus climate give the top 3 crops with suitability scores. These are scores, not yield guarantees.
- **Weather Intelligence:** a 7-day forecast for the farm's location, with alerts for spraying, heat, frost and dry spells.
- **Smart Irrigation:** advice on whether to irrigate, how much and when. It is advisory only and never switches a pump.
- **Market Intelligence:** mandi prices, a 30-day trend, MSP, and nearby mandis compared.
- **AI Assistant:** chat or voice, answered from ICAR, KVK and NIPHM documents through RAG (hybrid pgvector + full-text search), citing the document and page.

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

## Assistant knowledge base (RAG)

```
sources.json → download PDFs → text per page → 700-char chunks → multilingual embeddings → Postgres + pgvector
question → Hindi farm-word expansion + crop filter → vector search ⊕ full-text search (RRF) → top passages → Claude → answer with page citations
```

- **Documents:** [ml-service/knowledge/sources.json](ml-service/knowledge/sources.json) lists 10 public ICAR, KVK and NIPHM PDFs (1,441 chunks). The PDFs are downloaded at ingest time and are not stored in git.
- **Embeddings:** `paraphrase-multilingual-MiniLM-L12-v2` (384 dimensions) through fastembed (ONNX, no torch). Hindi questions match English documents.
- **Search:** pgvector HNSW (cosine) and a Postgres GIN full-text index, fused with Reciprocal Rank Fusion. A question that names a crop searches only that crop's documents.
- **Eval:** `python -m rag.eval`, 14 questions (half in Hindi). Hybrid search: passage hit@1 11/14, hit@3 13/14; vector search only: 9/14 and 12/14. Off-topic questions are dropped below a cosine score of 0.48.
- **Without Bedrock**, the assistant quotes the most relevant excerpts with links. **Without the database**, it falls back to the curated passages in `backend/src/data/knowledge.js`.

Run it locally:

```bash
docker run -d --name pgvector -e POSTGRES_USER=agrismart -e POSTGRES_PASSWORD=agrismart -e POSTGRES_DB=agrismart -p 5432:5432 pgvector/pgvector:pg17
cd ml-service && export DATABASE_URL=postgresql://agrismart:agrismart@localhost:5432/agrismart
python -m rag.ingest     # about 1 minute; run again after editing sources.json
python -m rag.eval
```

To add a document, add it to `sources.json` and push: the deploy indexes it.

## Before a real launch

- An agronomist or KVK must review all treatment and advice text, and the documents in `ml-service/knowledge/sources.json`.
- Measure disease-model accuracy on real field photos.
- Get licences for the landing-page photos (`frontend/public/images`).

AWS deployment: [infrastructure/aws/README.md](infrastructure/aws/README.md).
