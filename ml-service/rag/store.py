"""Vector store for the assistant's knowledge base: PostgreSQL + pgvector.

Embeddings: paraphrase-multilingual-MiniLM-L12-v2 (384 dims) through fastembed (ONNX, no torch).
It is multilingual, so a question in Hindi or Marathi finds the matching passage in an
English ICAR document. Vectors are L2-normalised and searched by cosine distance on an HNSW index.

Search is hybrid: the vector search and a Postgres full-text search (GIN index) each rank
candidates, and Reciprocal Rank Fusion merges the two lists. The query is first expanded and
crop-filtered by rag/query.py.

Set DATABASE_URL (e.g. postgresql://agrismart:secret@postgres:5432/agrismart).
"""
from __future__ import annotations

import os
from functools import lru_cache

import numpy as np

EMBED_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
DIM = 384
# Bump when chunking or the embedding model changes: every document is then re-indexed.
PIPELINE = f"v1:{EMBED_MODEL}:chunk700"

SCHEMA = f"""
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS rag_documents (
    id          text PRIMARY KEY,
    title       text NOT NULL,
    publisher   text NOT NULL,
    url         text NOT NULL,
    crops       text[] NOT NULL DEFAULT '{{}}',
    pipeline    text NOT NULL,
    sha256      text NOT NULL,
    pages       int  NOT NULL,
    chunks      int  NOT NULL,
    ingested_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rag_chunks (
    id        bigserial PRIMARY KEY,
    doc_id    text NOT NULL REFERENCES rag_documents(id) ON DELETE CASCADE,
    page      int  NOT NULL,
    chunk     int  NOT NULL,
    text      text NOT NULL,
    embedding vector({DIM}) NOT NULL
);
CREATE INDEX IF NOT EXISTS rag_chunks_embedding_idx ON rag_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS rag_chunks_doc_idx ON rag_chunks (doc_id);
ALTER TABLE rag_chunks ADD COLUMN IF NOT EXISTS tsv tsvector
    GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;
CREATE INDEX IF NOT EXISTS rag_chunks_tsv_idx ON rag_chunks USING gin (tsv);
"""


def database_url() -> str | None:
    return os.environ.get("DATABASE_URL") or None


def connect(timeout: int = 5):
    import psycopg
    from pgvector.psycopg import register_vector

    conn = psycopg.connect(database_url(), autocommit=True, connect_timeout=timeout)
    conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
    register_vector(conn)
    return conn


def ensure_schema(conn) -> None:
    conn.execute(SCHEMA)


@lru_cache(maxsize=1)
def _embedder():
    from fastembed import TextEmbedding

    return TextEmbedding(EMBED_MODEL, cache_dir=os.environ.get("FASTEMBED_CACHE_PATH"))


def embed(texts: list[str], batch_size: int = 64) -> np.ndarray:
    vecs = np.array(list(_embedder().embed(texts, batch_size=batch_size)), dtype=np.float32)
    return vecs / (np.linalg.norm(vecs, axis=1, keepdims=True) + 1e-12)


_conn = None


def _search_conn():
    """One long-lived connection for the API, reopened if it drops."""
    global _conn
    if _conn is None or _conn.closed:
        _conn = connect(timeout=2)  # short: /health must answer within the container healthcheck
    return _conn


RRF_K = 60          # Reciprocal Rank Fusion constant (Cormack et al., 2009)
CANDIDATES = 30     # taken from each of the two searches before fusion

_SELECT = """
    SELECT c.id, c.doc_id, d.title, d.publisher, d.url, c.page, c.chunk, c.text,
           1 - (c.embedding <=> %(vec)s) AS score
    FROM rag_chunks c JOIN rag_documents d ON d.id = c.doc_id
    WHERE (%(crops)s::text[] IS NULL OR d.crops && %(crops)s::text[])
"""
_VECTOR_SQL = _SELECT + " ORDER BY c.embedding <=> %(vec)s LIMIT %(n)s"
_TEXT_SQL = _SELECT + """ AND c.tsv @@ to_tsquery('english', %(terms)s)
    ORDER BY ts_rank_cd(c.tsv, to_tsquery('english', %(terms)s)) DESC LIMIT %(n)s"""


def _run(sql: str, params: dict) -> list[tuple]:
    global _conn
    try:
        return _search_conn().execute(sql, params).fetchall()
    except Exception:
        _conn = None  # stale connection: retry once with a fresh one
        return _search_conn().execute(sql, params).fetchall()


def search(query: str, k: int = 5, min_score: float = 0.0, hybrid: bool = True) -> list[dict]:
    """Top-k passages. `score` is the cosine similarity (1 = same meaning) and is what
    min_score filters on; the order comes from the fused ranking."""
    from rag.query import crops_in, english_terms, expand

    expanded = expand(query)
    params = {"vec": embed([expanded])[0], "crops": crops_in(query) or None, "n": CANDIDATES}

    rows: dict[int, tuple] = {}
    fused: dict[int, float] = {}
    lists = [_run(_VECTOR_SQL, params)]
    terms = english_terms(expanded)
    if hybrid and terms:
        lists.append(_run(_TEXT_SQL, {**params, "terms": " | ".join(terms)}))
    for ranked in lists:
        for rank, row in enumerate(ranked):
            rows[row[0]] = row
            fused[row[0]] = fused.get(row[0], 0.0) + 1.0 / (RRF_K + rank + 1)

    best = sorted(fused, key=fused.get, reverse=True)
    out = []
    for cid in best:
        _, doc, title, pub, url, page, chunk, text, score = rows[cid]
        if score < min_score:
            continue
        out.append({"id": f"{doc}#p{page}-{chunk}", "docId": doc, "title": title, "publisher": pub,
                    "url": url, "page": page, "text": text, "score": round(float(score), 3)})
        if len(out) == k:
            break
    return out


def status() -> dict:
    if not database_url():
        return {"enabled": False, "reason": "DATABASE_URL not set"}
    try:
        docs, chunks = _search_conn().execute(
            "SELECT (SELECT count(*) FROM rag_documents), (SELECT count(*) FROM rag_chunks)").fetchone()
        return {"enabled": True, "documents": docs, "chunks": chunks, "embedModel": EMBED_MODEL}
    except Exception as e:  # database down or schema missing
        return {"enabled": False, "reason": type(e).__name__}
