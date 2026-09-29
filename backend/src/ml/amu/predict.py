import os
import sys
import joblib
import pandas as pd

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PARENT_DIR = os.path.dirname(BASE_DIR)

if PARENT_DIR not in sys.path:
    sys.path.append(PARENT_DIR)

from compliance.check_compliance import check_fssai

# ---------------- LOAD MODEL ----------------

model = joblib.load(os.path.join(BASE_DIR, "models", "amu_model.pkl"))
animal_encoder = joblib.load(os.path.join(BASE_DIR, "models", "animal_encoder.pkl"))
drug_encoder = joblib.load(os.path.join(BASE_DIR, "models", "drug_encoder.pkl"))
tissue_encoder = joblib.load(os.path.join(BASE_DIR, "models", "tissue_encoder.pkl"))
status_encoder = joblib.load(os.path.join(BASE_DIR, "models", "status_encoder.pkl"))

# Official AMU reference
amu = pd.read_csv(os.path.join(BASE_DIR, "datasets", "amu_master.csv"))

# ---------------- INPUT NORMALIZATION ----------------

def clean_text(value):
    return " ".join(
        str(value).replace("\u00A0", " ").split()
    ).lower()


def normalize_animal(animal):
    animal = clean_text(animal)

    aliases = {
        "cow": "Cattle",
        "cattle": "Cattle",
        "buffalo": "Buffalo",
        "goat": "Goat",
        "sheep": "Sheep",
        "hen": "Chicken",
        "chicken": "Chicken",
        "poultry": "Chicken",
        "fish": "Fish"
    }

    return aliases.get(animal, animal.title())


def normalize_drug(drug):
    drug = clean_text(drug)
    mapping = {d.lower(): d for d in drug_encoder.classes_}
    return mapping.get(drug, drug)


# ---------------- REAL-WORLD VALIDATION ----------------

WEIGHT_LIMITS = {
    "Chicken": (0.5, 15),
    "Goat": (10, 150),
    "Sheep": (15, 180),
    "Fish": (0.1, 100),
    "Cattle": (50, 1500),
    "Buffalo": (80, 1800)
}

DOSE_LIMITS = {
    "Chicken": 20,
    "Goat": 100,
    "Sheep": 100,
    "Fish": 20,
    "Cattle": 500,
    "Buffalo": 600
}


def validate_weight(animal, weight):
    if animal in WEIGHT_LIMITS:
        low, high = WEIGHT_LIMITS[animal]

        if not (low <= weight <= high):
            return f"Unrealistic weight for {animal}. Expected {low}-{high} kg."

    return None


def validate_dose(animal, dose):
    if animal in DOSE_LIMITS:
        if dose > DOSE_LIMITS[animal]:
            return f"Dose appears unrealistic for {animal}."

    return None


# ---------------- RISK SCORE ----------------

def calculate_risk(status):

    if status == "Normal":
        return 15

    elif status == "Underdose":
        return 60

    elif status == "Overuse":
        return 65

    elif status == "Overdose":
        return 90

    return 90


# ---------------- MAIN FUNCTION ----------------

def predict_amu(prescription):

    try:

        required_fields = [
            "animalType",
            "weightKg",
            "drug",
            "doseMl",
            "treatmentDays"
        ]

        # Missing fields
        for field in required_fields:

            if field not in prescription:
                return {
                    "error": f"Missing field: {field}"
                }

        # Empty validation
        if not str(prescription["animalType"]).strip():
            return {
                "error": "Animal type cannot be empty."
            }

        if not str(prescription["drug"]).strip():
            return {
                "error": "Drug cannot be empty."
            }

        # Normalize input
        animal = normalize_animal(
            prescription["animalType"]
        )

        drug = normalize_drug(
            prescription["drug"]
        )

        # Numeric validation
        try:
            weight = float(
                prescription["weightKg"]
            )
        except:
            return {
                "error": "Weight must be a valid number."
            }

        try:
            dose = float(
                prescription["doseMl"]
            )
        except:
            return {
                "error": "Dose must be a valid number."
            }

        try:
            treatment_days = int(
                float(prescription["treatmentDays"])
            )
        except:
            return {
                "error": "Treatment days must be a valid number."
            }

        # Positive validation
        if weight <= 0:
            return {
                "error": "Weight must be greater than 0."
            }

        if dose <= 0:
            return {
                "error": "Dose must be greater than 0."
            }

        if treatment_days <= 0:
            return {
                "error": "Treatment days must be greater than 0."
            }

        # Supported animal
        if animal not in animal_encoder.classes_:
            return {
                "error": "Unsupported Animal"
            }

        # Supported drug
        if drug not in drug_encoder.classes_:
            return {
                "error": "Drug not available in the current AMU reference.",
                "enteredDrug": prescription["drug"],
                "supportedDrugs": len(
                    drug_encoder.classes_
                )
            }

        # Real-world validation
        weight_error = validate_weight(
            animal,
            weight
        )

        if weight_error:
            return {
                "error": weight_error
            }

        dose_error = validate_dose(
            animal,
            dose
        )

        if dose_error:
            return {
                "error": dose_error
            }

        # ---------------- AMU REFERENCE LOOKUP ----------------

        rows = amu[
            (amu["Drug"] == drug) &
            (amu["Animal"] == animal)
        ]

        if rows.empty:
            return {
                "error":
                    f"No AMU reference found for {animal} and {drug}."
            }

        # Duplicate protection
        if len(rows) > 1:
            return {
                "error":
                    f"Duplicate AMU reference found for {animal} and {drug}. "
                    "Please verify the dataset."
            }

        row = rows.iloc[0]

        tissue = row["Tissue"]

        recommended = float(
            row["Recommended_Dose_ml_per_100kg"]
        )

        max_days = int(
            row["Max_Treatment_Days"]
        )

        # ---------------- CALCULATE IDEAL DOSE ----------------

        ideal_dose = (
            weight / 100
        ) * recommended

        # ---------------- ML INPUT ----------------

        sample = pd.DataFrame([{
            "Animal_Type": animal,
            "Drug": drug,
            "Tissue": tissue,
            "Weight_Kg": weight,
            "Recommended_Dose": recommended,
            "Given_Dose": dose,
            "Treatment_Days": treatment_days,
            "Max_Treatment_Days": max_days
        }])

        sample["Animal_Type"] = animal_encoder.transform(
            sample["Animal_Type"]
        )

        sample["Drug"] = drug_encoder.transform(
            sample["Drug"]
        )

        sample["Tissue"] = tissue_encoder.transform(
            sample["Tissue"]
        )

        # ---------------- ML PREDICTION ----------------

        prediction = model.predict(sample)

        ml_status = status_encoder.inverse_transform(
            prediction
        )[0]

        # ---------------- SAFETY RULE OVERRIDE ----------------
        #
        # These are project-defined decision thresholds:
        #
        # < 75% of ideal dose  -> Underdose
        # > 125% of ideal dose  -> Overdose
        # treatment > max days -> Overuse
        #
        # Otherwise use ML prediction.

        if dose < ideal_dose * 0.75:

            status = "Underdose"

        elif dose > ideal_dose * 1.25:

            status = "Overdose"

        elif treatment_days > max_days:

            status = "Overuse"

        else:

            status = ml_status

        # ---------------- RISK ----------------

        risk = calculate_risk(status)

        # ---------------- REASON ----------------

        if status == "Normal":

            reason = (
                "Dose and treatment duration "
                "are within recommended limits."
            )

        elif status == "Underdose":

            reason = (
                f"Given dose ({dose} ml) is below "
                f"75% of the calculated ideal dose "
                f"({ideal_dose:.2f} ml)."
            )

        elif status == "Overdose":

            reason = (
                f"Given dose ({dose} ml) exceeds "
                f"125% of the calculated ideal dose "
                f"({ideal_dose:.2f} ml)."
            )

        elif status == "Overuse":

            reason = (
                f"Treatment exceeded the recommended "
                f"maximum of {max_days} days."
            )

        else:

            reason = "AMU status detected by the ML model."

        # ---------------- FSSAI COMPLIANCE ----------------

        compliance = check_fssai(status)

        # ---------------- FINAL RESULT ----------------

        return {

            "status": status,

            "tissue": tissue,

            "recommendedDose": recommended,

            "calculatedIdealDose": round(
                ideal_dose,
                2
            ),

            "givenDose": dose,

            "maxTreatmentDays": max_days,

            "treatmentDays": treatment_days,

            "riskScore": risk,

            "reason": reason,

            "fssaiCompliance":
                compliance["compliance"],

            "fssaiRule":
                compliance["rule"]
        }

    except Exception as e:

        return {
            "error": str(e)
        }