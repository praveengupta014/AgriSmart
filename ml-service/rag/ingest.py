"""Index the documents in knowledge/sources.json into pgvector.

    DATABASE_URL=postgresql://... python -m rag.ingest            # new or changed documents only
    DATABASE_URL=postgresql://... python -m rag.ingest --force    # re-index everything

For each document: download the PDF (kept in knowledge/pdfs/, not in git), extract text page
by page, split it into overlapping chunks, embed them and replace that document's rows.
A document already indexed from the same URL with the same pipeline is skipped without
downloading, so this is cheap to run on every deploy.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import logging
import re
import sys
import time
import urllib.request
from pathlib import Path

from rag import store

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "knowledge" / "sources.json"
PDF_DIR = ROOT / "knowledge" / "pdfs"

CHUNK_CHARS = 700
OVERLAP_CHARS = 150
MIN_CHUNK_CHARS = 120

log = logging.getLogger("rag.ingest")


def download(doc: dict) -> Path:
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    path = PDF_DIR / f"{doc['id']}.pdf"
    if path.exists() and path.stat().st_size > 0:
        return path
    log.info("  downloading %s", doc["url"])
    req = urllib.request.Request(doc["url"], headers={"User-Agent": "Mozilla/5.0 (AgriSmart ingest)"})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    if not data.startswith(b"%PDF"):
        raise ValueError("response is not a PDF")
    path.write_bytes(data)
    return path


def clean(text: str) -> str:
    text = text.replace("\x00", "").replace("\u00ad", "")  # NUL bytes (Postgres rejects them), soft hyphens
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)       # words broken across lines
    text = re.sub(r"\.{4,}", " ", text)                # table-of-contents dot leaders
    return re.sub(r"\s+", " ", text).strip()


def useful(chunk: str) -> bool:
    """Drop chunks that are mostly numbers, symbols or headers (tables, contents pages)."""
    letters = sum(ch.isalpha() for ch in chunk)
    return len(chunk) >= MIN_CHUNK_CHARS and letters / len(chunk) > 0.6


def split(text: str) -> list[str]:
    """Windows of about CHUNK_CHARS that end on a sentence boundary when one is near."""
    chunks, start = [], 0
    while start < len(text):
        end = min(start + CHUNK_CHARS, len(text))
        if end < len(text):
            cut = max(text.rfind(". ", start + CHUNK_CHARS // 2, end), text.rfind("। ", start + CHUNK_CHARS // 2, end))
            if cut != -1:
                end = cut + 1
        chunks.append(text[start:end].strip())
        if end >= len(text):
            break
        start = max(end - OVERLAP_CHARS, start + 1)
        nxt = text.find(" ", start)  # don't start mid-word
        start = nxt + 1 if 0 <= nxt < end else start
    return chunks


def extract(path: Path) -> list[tuple[int, str]]:
    from pypdf import PdfReader

    logging.getLogger("pypdf").setLevel(logging.ERROR)
    reader = PdfReader(path)
    out = []
    for number, page in enumerate(reader.pages, start=1):
        try:
            text = clean(page.extract_text() or "")
        except Exception:  # one broken page should not lose the document
            continue
        out += [(number, c) for c in split(text) if useful(c)]
    return out


def ingest_doc(conn, doc: dict, force: bool) -> str:
    row = conn.execute("SELECT url, pipeline FROM rag_documents WHERE id = %s", (doc["id"],)).fetchone()
    if row and row == (doc["url"], store.PIPELINE) and not force:
        return "unchanged"

    path = download(doc)
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    chunks = extract(path)
    if not chunks:
        raise ValueError("no extractable text (scanned PDF?)")
    t = time.time()
    vectors = store.embed([text for _, text in chunks])
    log.info("  %d chunks embedded in %.1fs", len(chunks), time.time() - t)

    pages = max(page for page, _ in chunks)
    with conn.transaction():
        conn.execute("DELETE FROM rag_documents WHERE id = %s", (doc["id"],))  # cascades to chunks
        conn.execute(
            "INSERT INTO rag_documents (id, title, publisher, url, crops, pipeline, sha256, pages, chunks)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (doc["id"], doc["title"], doc["publisher"], doc["url"], doc.get("crops", []),
             store.PIPELINE, sha, pages, len(chunks)))
        with conn.cursor() as cur:
            cur.executemany(
                "INSERT INTO rag_chunks (doc_id, page, chunk, text, embedding) VALUES (%s, %s, %s, %s, %s)",
                [(doc["id"], page, i, text, vec) for i, ((page, text), vec) in enumerate(zip(chunks, vectors))])
    return f"indexed {len(chunks)} chunks"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--force", action="store_true", help="re-index documents that are already indexed")
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    for noisy in ("httpx", "huggingface_hub", "fastembed"):
        logging.getLogger(noisy).setLevel(logging.WARNING)

    if not store.database_url():
        log.error("DATABASE_URL is not set")
        return 1
    docs = json.loads(SOURCES.read_text())["documents"]
    conn = store.connect()
    store.ensure_schema(conn)

    # Documents removed from sources.json are removed from the index too.
    keep = [d["id"] for d in docs]
    removed = conn.execute("DELETE FROM rag_documents WHERE NOT (id = ANY(%s)) RETURNING id", (keep,)).fetchall()
    for (doc_id,) in removed:
        log.info("removed %s (no longer in sources.json)", doc_id)

    failed = 0
    for doc in docs:
        log.info("%s", doc["id"])
        try:
            log.info("  %s", ingest_doc(conn, doc, args.force))
        except Exception as e:
            failed += 1
            log.warning("  FAILED: %s", e)

    docs_n, chunks_n = conn.execute(
        "SELECT (SELECT count(*) FROM rag_documents), (SELECT count(*) FROM rag_chunks)").fetchone()
    log.info("index: %d documents, %d chunks (%d failed)", docs_n, chunks_n, failed)
    return 1 if failed == len(docs) else 0


if __name__ == "__main__":
    sys.exit(main())
