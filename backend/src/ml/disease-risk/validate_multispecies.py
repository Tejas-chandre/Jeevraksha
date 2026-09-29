import json
from predict import predict_disease

CASES = [
    ("Cattle", ["Feels hot / fever", "Mouth / foot sores or blisters", "Difficulty walking / lameness"]),
    ("Buffalo", ["Feels hot / fever", "Reduced milk production", "Excessive salivation / drooling"]),
    ("Goat", ["Feels hot / fever", "Nose / eye discharge", "Loose motion / diarrhea", "Not eating / reduced feed intake"]),
    ("Sheep", ["Feels hot / fever", "Nose / eye discharge", "Weak / very tired", "Loose motion / diarrhea"]),
    ("Chicken", ["Coughing / sneezing", "Breathing difficulty / gasping", "Diarrhea / abnormal droppings", "Reduced egg production"]),
]

results = []
for species, symptoms in CASES:
    result = predict_disease({"species": species, "symptoms": symptoms})
    assert result["used"] is True
    assert result["symptomEvidenceUsed"] is True
    assert result["clinicalEvidenceLayer"] is True
    assert result["predictedDisease"]
    assert 0 <= result["confidence"] <= 1
    results.append({
        "species": species,
        "predictedDisease": result["predictedDisease"],
        "confidence": result["confidence"],
        "risk": result["risk"],
        "telemetryAvailable": result["telemetryAvailable"],
        "top3": sorted(result["probabilities"].items(), key=lambda x: x[1], reverse=True)[:3],
    })

with_iot = predict_disease({
    "species": "Cattle",
    "symptoms": ["fever"],
    "telemetry": {"temperature": 40.2, "heartRate": 95, "movement": 35},
    "baselineDeviations": {"temperature": {"deviation": 1.7}, "heartRate": {"deviation": 25}, "movement": {"deviation": -30}},
})
assert with_iot["telemetryAvailable"] is True
assert with_iot["missingTelemetry"] == []

without_iot = predict_disease({"species": "Cattle", "symptoms": ["fever"]})
assert without_iot["telemetryAvailable"] is False
assert "temperature" in without_iot["missingTelemetry"]

report = {
    "status": "PASS",
    "fiveSpecies": results,
    "iotWithTelemetry": True,
    "iotWithoutTelemetry": True,
    "clinicalValidation": False,
    "note": "Functional integration validation only; not a clinical accuracy benchmark."
}
print(json.dumps(report, indent=2))
