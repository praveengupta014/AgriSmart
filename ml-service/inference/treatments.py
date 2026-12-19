"""Verified treatment guidance, keyed by disease.

Blueprint rule: treatment text must come from a reviewed source, never from the model.
The model only outputs a class label; everything the farmer reads comes from this table.
Each entry must be reviewed by an agronomist / KVK before going live.
"""
from __future__ import annotations

SOURCE = "ICAR crop protection advisories (demo excerpt — review with KVK before launch)"

DISEASES: dict[str, dict] = {
    "tomato_early_blight": {
        "crop": "tomato", "name": "Early Blight", "hi": "अगेती झुलसा", "pathogen": "Alternaria solani",
        "symptoms": {"en": "Brown spots with concentric rings on older leaves, yellowing around spots.",
                     "hi": "पुराने पत्तों पर गोल छल्लों वाले भूरे धब्बे, धब्बों के आसपास पीलापन।"},
        "steps": {"en": ["Remove and destroy infected lower leaves.",
                         "Avoid overhead watering; water at the base in the morning.",
                         "Spray a recommended fungicide (e.g. mancozeb or chlorothalonil) as per label dose — confirm with your KVK.",
                         "Rotate crops; do not plant tomato/potato in the same plot next season."],
                  "hi": ["संक्रमित निचले पत्ते तोड़कर नष्ट करें।",
                         "ऊपर से पानी न डालें; सुबह जड़ों में पानी दें।",
                         "लेबल पर दी मात्रा में अनुशंसित फफूंदनाशक (जैसे मैंकोज़ेब) का छिड़काव करें — KVK से पुष्टि करें।",
                         "फसल चक्र अपनाएं; अगले मौसम उसी खेत में टमाटर/आलू न लगाएं।"]},
    },
    "tomato_leaf_curl": {
        "crop": "tomato", "name": "Leaf Curl Virus", "hi": "पत्ता मरोड़ विषाणु", "pathogen": "ToLCV (whitefly-borne)",
        "symptoms": {"en": "Leaves curl upward, become thick and small; plant growth stunted.",
                     "hi": "पत्ते ऊपर की ओर मुड़ते, मोटे और छोटे हो जाते हैं; पौधे की बढ़त रुकती है।"},
        "steps": {"en": ["Uproot and destroy infected plants early.",
                         "Control whitefly with yellow sticky traps.",
                         "Use resistant varieties next season."],
                  "hi": ["संक्रमित पौधे जल्दी उखाड़कर नष्ट करें।",
                         "पीले चिपचिपे ट्रैप से सफ़ेद मक्खी नियंत्रित करें।",
                         "अगले मौसम रोग-रोधी किस्में लगाएं।"]},
    },
    "wheat_yellow_rust": {
        "crop": "wheat", "name": "Yellow Rust", "hi": "पीला रतुआ", "pathogen": "Puccinia striiformis",
        "symptoms": {"en": "Yellow powdery stripes along the leaf veins.",
                     "hi": "पत्तों की नसों के साथ पीली पाउडर जैसी धारियां।"},
        "steps": {"en": ["Inspect the field in patches; act early.",
                         "Spray propiconazole 25 EC as per ICAR advisory dose.",
                         "Report outbreaks to the agriculture department."],
                  "hi": ["खेत में जगह-जगह जांच करें; जल्दी कार्रवाई करें।",
                         "ICAR सलाह अनुसार प्रोपिकोनाज़ोल 25 EC का छिड़काव करें।",
                         "प्रकोप की सूचना कृषि विभाग को दें।"]},
    },
    "potato_late_blight": {
        "crop": "potato", "name": "Late Blight", "hi": "पछेती झुलसा", "pathogen": "Phytophthora infestans",
        "symptoms": {"en": "Water-soaked dark patches on leaves, white mould underneath in humid weather.",
                     "hi": "पत्तों पर पानी से भीगे गहरे धब्बे, नमी में नीचे सफ़ेद फफूंद।"},
        "steps": {"en": ["Stop irrigation for a few days if the field is wet.",
                         "Spray a recommended fungicide immediately.",
                         "Destroy infected haulms before harvest."],
                  "hi": ["खेत गीला हो तो कुछ दिन सिंचाई रोकें।",
                         "तुरंत अनुशंसित फफूंदनाशक का छिड़काव करें।",
                         "कटाई से पहले संक्रमित डंठल नष्ट करें।"]},
    },
    "cotton_bacterial_blight": {
        "crop": "cotton", "name": "Bacterial Blight", "hi": "जीवाणु झुलसा", "pathogen": "Xanthomonas citri pv. malvacearum",
        "symptoms": {"en": "Angular water-soaked spots that turn brown; black arm on stems.",
                     "hi": "कोणीय पानी से भीगे धब्बे जो भूरे हो जाते हैं; तने पर काले निशान।"},
        "steps": {"en": ["Use treated seed.",
                         "Spray copper oxychloride + streptocycline as advised by KVK.",
                         "Remove crop debris after harvest."],
                  "hi": ["उपचारित बीज का प्रयोग करें।",
                         "KVK की सलाह से कॉपर ऑक्सीक्लोराइड + स्ट्रेप्टोसाइक्लिन छिड़कें।",
                         "कटाई के बाद फसल अवशेष हटाएं।"]},
    },
}

# PlantVillage folder names → keys above. Classes not listed here are still predicted,
# but the app shows "no verified guidance yet — contact KVK" instead of inventing steps.
PLANTVILLAGE_MAP = {
    "Tomato___Early_blight": "tomato_early_blight",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": "tomato_leaf_curl",
    "Potato___Late_blight": "potato_late_blight",
}

HEALTHY_SUFFIX = "___healthy"


def for_crop(crop: str) -> list[tuple[str, dict]]:
    return [(k, d) for k, d in DISEASES.items() if d["crop"] == crop]
