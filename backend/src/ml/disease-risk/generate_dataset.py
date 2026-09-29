import random
import pandas as pd

random.seed(26128)

SPECIES = ["Cattle", "Buffalo", "Goat", "Sheep", "Pig", "Chicken"]
DISEASES = ["Healthy", "FMD", "LSD", "Mastitis", "PPR", "RespiratoryDisease"]

# Prototype/demo training data generator. These are simulated patterns, not clinical labels.
PROFILES = {
    "Healthy": {"fever": .04, "lesions": .02, "cough": .04, "diarrhea": .03, "appetiteLoss": .04, "nasalDischarge": .03, "lameness": .03},
    "FMD": {"fever": .82, "lesions": .86, "cough": .08, "diarrhea": .10, "appetiteLoss": .72, "nasalDischarge": .05, "lameness": .72},
    "LSD": {"fever": .78, "lesions": .88, "cough": .15, "diarrhea": .12, "appetiteLoss": .70, "nasalDischarge": .12, "lameness": .35},
    "Mastitis": {"fever": .55, "lesions": .03, "cough": .02, "diarrhea": .03, "appetiteLoss": .48, "nasalDischarge": .02, "lameness": .10},
    "PPR": {"fever": .82, "lesions": .42, "cough": .66, "diarrhea": .74, "appetiteLoss": .82, "nasalDischarge": .70, "lameness": .10},
    "RespiratoryDisease": {"fever": .62, "lesions": .03, "cough": .86, "diarrhea": .12, "appetiteLoss": .55, "nasalDischarge": .78, "lameness": .05},
}

BASE_TEMP = {"Cattle": 38.5, "Buffalo": 38.3, "Goat": 39.0, "Sheep": 39.0, "Pig": 39.0, "Chicken": 41.0}
BASE_HR = {"Cattle": 65, "Buffalo": 60, "Goat": 90, "Sheep": 80, "Pig": 75, "Chicken": 250}

rows = []
for _ in range(24000):
    disease = random.choice(DISEASES)
    species = random.choice(SPECIES)
    profile = PROFILES[disease]
    age = random.randint(1, 12)
    vaccinated = random.random() < (0.82 if disease == "Healthy" else 0.55)

    symptoms = {k: int(random.random() < v) for k, v in profile.items()}
    temp_dev = random.gauss(0.1 if disease == "Healthy" else 1.4, 0.55 if disease != "Healthy" else 0.25)
    hr_dev = random.gauss(0.02 if disease == "Healthy" else 0.18, 0.08)
    movement_dev = random.gauss(-0.03 if disease == "Healthy" else -0.28, 0.08)

    # Make IoT availability realistic: about 60% of training examples have telemetry.
    telemetry_available = int(random.random() < 0.60)
    if telemetry_available:
        temperature = BASE_TEMP[species] + temp_dev
        heart_rate = BASE_HR[species] * (1 + hr_dev)
        movement = max(0, min(100, 60 * (1 + movement_dev)))
    else:
        temperature = None
        heart_rate = None
        movement = None
        temp_dev = None
        hr_dev = None
        movement_dev = None

    mortality_count = 0
    if disease != "Healthy" and random.random() < 0.12:
        mortality_count = random.choice([1, 1, 2])
    recent_cases = max(0, int(random.gauss(1 if disease == "Healthy" else 4, 1.5)))
    nearby_cases = max(0, int(random.gauss(0 if disease == "Healthy" else 2.5, 1.2)))
    mortality_rate = max(0, min(100, random.gauss(2 if disease == "Healthy" else 12, 5)))

    rows.append({
        "species": species, "ageYears": age, "vaccinated": int(vaccinated),
        **symptoms,
        "mortalityCount": mortality_count, "recentCases": recent_cases,
        "nearbyCases": nearby_cases, "mortalityRate": round(mortality_rate, 2),
        "temperature": temperature, "heartRate": heart_rate, "movement": movement,
        "temperatureDeviation": temp_dev, "heartRateDeviation": hr_dev,
        "movementDeviation": movement_dev, "telemetryAvailable": telemetry_available,
        "disease": disease,
    })

pd.DataFrame(rows).to_csv("datasets/disease_risk_dataset.csv", index=False)
print("Created 24,000-row prototype disease-risk dataset.")
