import os
import joblib
import pandas as pd
from datetime import datetime
from compliance.check_compliance import check_fssai

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Load models
model = joblib.load(os.path.join(BASE_DIR, "models", "mrl_model.pkl"))
animal_encoder = joblib.load(os.path.join(BASE_DIR, "models", "animal_encoder.pkl"))
drug_encoder = joblib.load(os.path.join(BASE_DIR, "models", "drug_encoder.pkl"))
tissue_encoder = joblib.load(os.path.join(BASE_DIR, "models", "tissue_encoder.pkl"))
status_encoder = joblib.load(os.path.join(BASE_DIR, "models", "status_encoder.pkl"))

# Load Codex
codex = pd.read_csv(os.path.join(BASE_DIR, "datasets", "codex_mrl_master.csv"))

# ---------------- NORMALIZATION ----------------

def clean_text(value):
    return str(value).replace("\u00A0", " ").strip().lower()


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


def normalize_product(product):
    product = clean_text(product)

    aliases = {
        "milk": "Milk",
        "meat": "Meat",
        "egg": "Eggs",
        "eggs": "Eggs"
    }

    return aliases.get(product, product.title())


def normalize_drug(drug):
    drug = clean_text(drug)
    mapping = {d.lower(): d for d in drug_encoder.classes_}
    return mapping.get(drug, drug)


# ---------------- VALIDATION ----------------

WEIGHT_LIMITS = {
    "Chicken": (0.5, 15),
    "Goat": (10, 150),
    "Sheep": (15, 180),
    "Fish": (0.1, 100),
    "Cattle": (50, 1500),
    "Buffalo": (80, 1800)
}


def validate_weight(animal, weight):
    if animal in WEIGHT_LIMITS:
        low, high = WEIGHT_LIMITS[animal]
        if not (low <= weight <= high):
            return f"Unrealistic weight for {animal}. Expected {low}-{high} kg."
    return None


def validate_dose(animal, dose):
    limits = {
        "Chicken": 20,
        "Goat": 100,
        "Sheep": 100,
        "Fish": 20,
        "Cattle": 500,
        "Buffalo": 600
    }

    if animal in limits and dose > limits[animal]:
        return f"Dose appears unrealistic for {animal}."
    return None


# ---------------- BUSINESS LOGIC ----------------

def estimate_residue(mrl, days, withdrawal):
    if days > withdrawal:
        return int(mrl * 0.6)
    elif days == withdrawal:
        return int(mrl)
    return int(mrl * 1.5)


def calculate_risk(days, withdrawal):
    if days > withdrawal:
        return 15
    elif days == withdrawal:
        return 50
    return 90


# ---------------- MAIN ----------------

def predict_mrl(data):

    try:
        # Fallback aliases for input parameters
        if "productType" not in data and "tissue" in data:
            data["productType"] = data["tissue"]
        if "doseMl" not in data and "givenDose" in data:
            data["doseMl"] = data["givenDose"]
        if "animalType" not in data and "animal" in data:
            data["animalType"] = data["animal"]

        required = [
            "animalType",
            "productType",
            "weightKg",
            "drug",
            "doseMl",
            "prescriptionDate"
        ]

        for field in required:
            if field not in data:
                return {"error": f"Missing field: {field}"}

        animal = normalize_animal(data["animalType"])
        product = normalize_product(data["productType"])
        drug = normalize_drug(data["drug"])

        if not animal:
            return {"error": "Animal type cannot be empty."}

        if not product:
            return {"error": "Product type cannot be empty."}

        if not drug:
            return {"error": "Drug cannot be empty."}

        try:
            weight = float(data["weightKg"])
        except:
            return {"error": "Weight must be a valid number."}

        try:
            dose = float(data["doseMl"])
        except:
            return {"error": "Dose must be a valid number."}

        if weight <= 0:
            return {"error": "Weight must be greater than 0."}

        if dose <= 0:
            return {"error": "Dose must be greater than 0."}

        if animal not in animal_encoder.classes_:
            return {"error": "Unsupported Animal"}

        if drug not in drug_encoder.classes_:
            return {"error": "Unsupported Drug"}

        weight_error = validate_weight(animal, weight)
        if weight_error:
            return {"error": weight_error}

        dose_error = validate_dose(animal, dose)
        if dose_error:
            return {"error": dose_error}

        valid_products = sorted(
            codex[codex["Animal"] == animal]["Tissue"].unique().tolist()
        )

        if product not in valid_products:
            return {
                "error": f"Invalid product type for {animal}. Allowed: {', '.join(valid_products)}"
            }

        rows = codex[
            (codex["Animal"] == animal) &
            (codex["Drug"] == drug) &
            (codex["Tissue"] == product)
        ]

        if rows.empty:
            return {"error": f"No Codex MRL found for {animal} ({product})."}

        row = rows.iloc[0]

        withdrawal = int(row["Withdrawal_Days"])
        mrl = int(row["MRL_Value"])
        tissue = row["Tissue"]
        unit = str(row.get("Unit", "µg/kg")) if "Unit" in row and pd.notna(row["Unit"]) else "µg/kg"
        source = str(row.get("Source", "Codex")) if "Source" in row and pd.notna(row["Source"]) else "Codex"

        try:
            prescription_date = datetime.strptime(
                data["prescriptionDate"],
                "%Y-%m-%d"
            )
        except:
            return {"error": "Invalid date format. Use YYYY-MM-DD."}

        today = datetime.today()

        if prescription_date > today:
            return {"error": "Prescription date cannot be in the future."}

        days = (today - prescription_date).days

        residue = estimate_residue(mrl, days, withdrawal)
        risk = calculate_risk(days, withdrawal)

        sample = pd.DataFrame([{
            "Animal_Type": animal,
            "Drug": drug,
            "Tissue": tissue,
            "Weight_Kg": weight,
            "Dose_ml": dose,
            "Days_Since_Last_Dose": days,
            "Withdrawal_Period": withdrawal,
            "MRL_Limit": mrl,
            "Residue_Level": residue
        }])

        sample["Animal_Type"] = animal_encoder.transform(sample["Animal_Type"])
        sample["Drug"] = drug_encoder.transform(sample["Drug"])
        sample["Tissue"] = tissue_encoder.transform(sample["Tissue"])

        prediction = model.predict(sample)
        status = status_encoder.inverse_transform(prediction)[0]

        if status == "Safe":
            reason = f"Withdrawal period completed ({days}/{withdrawal} days)."
        elif status == "Warning":
            reason = f"Withdrawal period just completed ({days}/{withdrawal} days)."
        else:
            reason = f"Withdrawal period not completed ({days}/{withdrawal} days)."

        compliance = check_fssai(status)

        return {
            "status": status,
            "tissue": tissue,
            "daysSinceLastDose": days,
            "withdrawalPeriod": withdrawal,
            "withdrawalDays": withdrawal,
            "mrlLimit": mrl,
            "mrlValue": mrl,
            "unit": unit,
            "source": source,
            "estimatedResidue": residue,
            "riskScore": risk,
            "reason": reason,
            "compliance": compliance["compliance"],
            "fssaiCompliance": compliance["compliance"],
            "fssaiRule": compliance["rule"]
        }

    except Exception as e:
        return {"error": str(e)}