import json
import os
import joblib
import pandas as pd

BASE = os.path.dirname(os.path.abspath(__file__))
MODEL = joblib.load(os.path.join(BASE, "models", "disease_risk_model.pkl"))
with open(os.path.join(BASE, "clinical_sign_evidence.json"), "r", encoding="utf-8") as f:
    CLINICAL = json.load(f)

FEATURES = [
    "species", "ageYears", "vaccinated", "fever", "lesions", "cough", "diarrhea",
    "appetiteLoss", "nasalDischarge", "lameness", "mortalityCount", "recentCases",
    "nearbyCases", "mortalityRate", "temperature", "heartRate", "movement",
    "temperatureDeviation", "heartRateDeviation", "movementDeviation", "telemetryAvailable"
]

ALIASES = {
    "cow": "Cattle", "cattle": "Cattle", "buffalo": "Buffalo", "goat": "Goat",
    "sheep": "Sheep", "hen": "Chicken", "chicken": "Chicken", "poultry": "Chicken"
}
SYMPTOM_ALIASES = {
    "fever": ["fever", "high temperature", "pyrexia"],
    "lesions": ["lesion", "lesions", "mouth lesion", "skin lesion", "blister", "nodules", "sore"],
    "cough": ["cough", "coughing", "respiratory"],
    "diarrhea": ["diarrhea", "diarrhoea", "loose motion", "loose stool"],
    "appetiteLoss": ["appetite loss", "loss of appetite", "reduced feeding", "reduced appetite", "not eating", "inappetence"],
    "nasalDischarge": ["nasal discharge", "runny nose", "nasal discharge", "nasal"],
    "lameness": ["lameness", "difficulty walking", "unable to walk", "limping", "difficulty moving"],
}

def clean_species(v):
    return ALIASES.get(str(v or "").strip().lower(), str(v or "Livestock").strip().title())

def symptom_flags(symptoms):
    values = {k: 0 for k in SYMPTOM_ALIASES}
    for raw in symptoms or []:
        s = str(raw).strip().lower()
        for key, aliases in SYMPTOM_ALIASES.items():
            if any(a in s for a in aliases):
                values[key] = 1
    return values

def clinical_adjustment(species, flags, base_pairs):
    # Source-derived clinical evidence adjusts model probabilities; it does not fabricate patient rows.
    scores = {str(k): float(v) for k, v in base_pairs}
    if not any(flags.values()):
        return scores, 0.0
    for disease, info in CLINICAL.get("diseases", {}).items():
        if species not in info.get("species", []):
            continue
        signs = set(info.get("symptoms", []))
        matches = sum(flags.get(s, 0) for s in signs)
        if matches:
            coverage = matches / max(1, len(signs))
            # Small, bounded evidence boost so species + symptoms matter without pretending to be clinical probability.
            boost = min(0.18, 0.04 + 0.14 * coverage)
            scores[disease] = scores.get(disease, 0.0) + boost
    total = sum(max(v, 0.0) for v in scores.values()) or 1.0
    scores = {k: v / total for k, v in scores.items()}
    return scores, 1.0

def predict_disease(data):
    symptoms = data.get("symptoms") or []
    flags = symptom_flags(symptoms)
    telemetry = data.get("telemetry") or {}
    deviations = data.get("baselineDeviations") or {}
    def val(*keys):
        for key in keys:
            if key in telemetry and telemetry[key] is not None:
                return telemetry[key]
        return None
    def dev(signal):
        item = deviations.get(signal) or {}
        return item.get("deviation") if item.get("deviation") is not None else None
    row = {
        "species": clean_species(data.get("species")),
        "ageYears": data.get("ageYears"),
        "vaccinated": int(bool(data.get("vaccinated", False))),
        **flags,
        "mortalityCount": data.get("mortalityCount", 0),
        "recentCases": data.get("recentCases", 0),
        "nearbyCases": data.get("nearbyCases", 0),
        "mortalityRate": data.get("mortalityRate", 0),
        "temperature": val("temperature"),
        "heartRate": val("heartRate"),
        "movement": val("movement", "activity"),
        "temperatureDeviation": dev("temperature"),
        "heartRateDeviation": dev("heartRate"),
        "movementDeviation": dev("movement"),
        "telemetryAvailable": int(any(val(k) is not None for k in ["temperature", "heartRate", "movement", "activity"])),
    }
    frame = pd.DataFrame([{k: row.get(k) for k in FEATURES}])
    probabilities = MODEL.predict_proba(frame)[0]
    classes = MODEL.named_steps["classifier"].classes_
    base_pairs = list(zip(classes, probabilities))
    adjusted, evidence_used = clinical_adjustment(row["species"], flags, base_pairs)
    pairs = sorted(adjusted.items(), key=lambda x: x[1], reverse=True)
    top = pairs[0]
    confidence = float(top[1])
    state = "INCONCLUSIVE" if confidence < 0.35 else "PREDICTED"
    if state == "INCONCLUSIVE":
        risk = "INCONCLUSIVE"
    elif confidence >= 0.70 or row["mortalityCount"] >= 2 or row["nearbyCases"] >= 4:
        risk = "HIGH"
    elif confidence >= 0.50:
        risk = "MEDIUM"
    else:
        risk = "LOW"
    return {
        "used": True, "state": state, "risk": risk, "confidence": round(confidence, 3),
        "predictedDisease": top[0],
        "probabilities": {str(k): round(float(v), 4) for k, v in pairs},
        "telemetryAvailable": bool(row["telemetryAvailable"]),
        "missingTelemetry": [k for k in ["temperature", "heartRate", "movement"] if row[k] is None],
        "model": "JeevRaksha Disease Risk Model v3.0.0",
        "validation": "Real-source disease surveillance model with source-derived clinical-sign evidence; not clinically validated. Veterinary verification required.",
        "trainingDataStatus": "REAL_SOURCE_DATA",
        "symptomEvidenceUsed": bool(any(flags.values())),
        "clinicalEvidenceLayer": bool(evidence_used),
    }
