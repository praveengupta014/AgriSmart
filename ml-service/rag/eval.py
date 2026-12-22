"""Retrieval eval for the assistant knowledge base.

    DATABASE_URL=postgresql://... python -m rag.eval

For each question (half in Hindi), checks whether a passage containing the expected keyword is
ranked first (hit@1) or in the top 3 (hit@3), with and without the full-text half of hybrid
search. Also prints the cosine scores used to pick RAG_MIN_SCORE in backend/src/services/rag.js:
the weakest on-topic top hit should stay above it and every off-topic question below it.
Add a case whenever the assistant gets a question wrong.
"""
from __future__ import annotations

import logging

from rag import store

CASES = [  # (question, keyword the top passages should contain)
    ("How to control late blight in potato?", "late blight"),
    ("आलू में झुलसा रोग का उपचार", "blight"),
    ("टमाटर के पत्तों पर भूरे धब्बे हैं, क्या करें?", "spot"),
    ("tomato leaf curl virus whitefly control", "leaf curl"),
    ("टमाटर में फल छेदक कीट", "fruit borer"),
    ("सरसों में माहू कीट का नियंत्रण कैसे करें", "aphid"),
    ("mustard aphid economic threshold", "aphid"),
    ("सरसों की बुवाई का सही समय", "sowing"),
    ("When should I irrigate wheat at crown root initiation stage?", "crown root"),
    ("गेहूं में पहली सिंचाई कब करें", "irrigation"),
    ("गेहूं में पीला रतुआ रोग", "rust"),
    ("धान में तना छेदक", "stem borer"),
    ("rice blast disease management", "blast"),
    ("धान की पत्ती लपेटक इल्ली", "leaf folder"),
]
OFF_TOPIC = [
    "What is the capital of France?",
    "मुझे क्रिकेट मैच का स्कोर बताओ",
    "best smartphone under 20000",
    "आज का मौसम कैसा रहेगा दिल्ली में",
]


def main() -> None:
    logging.disable(logging.WARNING)
    for hybrid in (False, True):
        hit1 = hit3 = 0
        top_scores, misses = [], []
        for question, keyword in CASES:
            hits = store.search(question, 3, hybrid=hybrid)
            texts = [h["text"].lower() for h in hits]
            hit1 += bool(texts) and keyword in texts[0]
            found = any(keyword in t for t in texts)
            hit3 += found
            top_scores.append(hits[0]["score"] if hits else 0.0)
            if not found:
                misses.append(question)
        off = max(store.search(q, 1, hybrid=hybrid)[0]["score"] for q in OFF_TOPIC)
        print(f"{'hybrid' if hybrid else 'vector only':12s} hit@1 {hit1}/{len(CASES)}  hit@3 {hit3}/{len(CASES)}"
              f"  weakest on-topic cos {min(top_scores):.3f}  strongest off-topic cos {off:.3f}")
        for q in misses:
            print(f"   miss: {q}")


if __name__ == "__main__":
    main()
