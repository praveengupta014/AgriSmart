"""Query understanding before vector search.

The indexed documents are in English and the embedding model is small, so farm words in
Hindi (माहू, तना छेदक, रतुआ ...) often miss. Two cheap, explainable steps fix most of it:

1. Expansion: append the English term for each known Hindi/Hinglish farm word.
2. Crop filter: if the question names a crop, search only documents tagged with that crop
   (sources.json → crops). Questions that name no crop search everything.
"""
from __future__ import annotations

import re

CROPS = {
    "tomato": ["tomato", "टमाटर", "tamatar"],
    "potato": ["potato", "आलू", "aloo", "alu"],
    "wheat": ["wheat", "गेहूं", "गेहूँ", "गेंहू", "gehun", "gehu"],
    "mustard": ["mustard", "rapeseed", "सरसों", "सरसो", "राई", "तोरिया", "sarson", "sarso"],
    "rice": ["rice", "paddy", "धान", "चावल", "dhan", "chawal"],
}

# Hindi / Hinglish farm term → English words used in ICAR and NIPHM documents.
GLOSSARY = {
    "माहू": "aphid", "चेपा": "aphid", "mahu": "aphid",
    "तना छेदक": "stem borer", "फल छेदक": "fruit borer", "छेदक": "borer",
    "पत्ती लपेटक": "leaf folder", "लपेटक": "leaf folder",
    "सफेद मक्खी": "whitefly", "सफ़ेद मक्खी": "whitefly", "दीमक": "termite",
    "इल्ली": "caterpillar larva", "सूंडी": "caterpillar larva", "कीट": "insect pest",
    "झुलसा": "blight", "अगेती झुलसा": "early blight", "पछेती झुलसा": "late blight",
    "रतुआ": "rust", "गेरुई": "rust", "पीला रतुआ": "yellow rust stripe rust",
    "झोंका": "blast", "ब्लास्ट": "blast", "उकठा": "wilt", "मुरझान": "wilt",
    "पत्ती मोड़क": "leaf curl", "पत्ती मरोड़": "leaf curl", "विषाणु": "virus",
    "धब्बे": "spots", "धब्बा": "spot", "भूरे": "brown", "पीले": "yellow", "सड़न": "rot",
    "रोग": "disease", "बीमारी": "disease", "फफूंद": "fungus fungicide",
    "सिंचाई": "irrigation", "पानी": "irrigation water", "बुवाई": "sowing", "बुआई": "sowing",
    "बीज उपचार": "seed treatment", "बीज": "seed", "खाद": "fertilizer", "उर्वरक": "fertilizer",
    "यूरिया": "urea nitrogen", "कटाई": "harvesting", "खरपतवार": "weed", "निराई": "weeding",
    "किस्म": "variety", "किस्में": "varieties", "मिट्टी": "soil", "उपज": "yield",
    "जैविक": "organic", "नीम": "neem", "छिड़काव": "spray", "दवा": "pesticide",
    "जड़": "root", "तना": "stem", "पत्ती": "leaf", "पत्ते": "leaves", "पत्तों": "leaves",
    "फल": "fruit", "फूल": "flowering", "पौधे": "plants",
}

_GLOSSARY = sorted(GLOSSARY.items(), key=lambda kv: -len(kv[0]))  # longest phrase first


def _contains(text: str, term: str) -> bool:
    if term.isascii():
        return re.search(rf"\b{re.escape(term)}\b", text) is not None
    return term in text  # Devanagari: \b is unreliable around matras


def crops_in(query: str) -> list[str]:
    q = query.lower()
    return [crop for crop, names in CROPS.items() if any(_contains(q, n) for n in names)]


def expand(query: str) -> str:
    q = query.lower()
    extra: list[str] = []
    for crop in crops_in(query):
        extra.append(crop)
    for term, english in _GLOSSARY:
        if _contains(q, term):
            extra.append(english)
            q = q.replace(term, " ")  # "तना छेदक" should not also add "stem"
    extra = list(dict.fromkeys(e for e in extra if e not in query.lower()))
    return f"{query} ({' '.join(extra)})" if extra else query


# Words that carry no meaning for keyword search (Postgres drops English stop words itself).
_NOISE = {"how", "what", "when", "which", "control", "management", "manage", "best", "time", "should", "do"}


def english_terms(expanded: str) -> list[str]:
    """Lower-case ASCII words of the expanded query, for the full-text half of hybrid search."""
    words = re.findall(r"[a-z]{3,}", expanded.lower())
    return list(dict.fromkeys(w for w in words if w not in _NOISE))
