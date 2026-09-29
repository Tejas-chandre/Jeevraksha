import pandas as pd
import os

# Load CSV safely
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RULES_PATH = os.path.join(BASE_DIR, "fssai_rules.csv")

rules = pd.read_csv(RULES_PATH)

def check_fssai(status):
    status = status.strip()

    # MRL
    if status == "Safe":
        return {
            "compliance": "Compliant",
            "rule": "Withdrawal period completed before food enters supply chain."
        }

    elif status == "Warning":
        return {
            "compliance": "Review Required",
            "rule": "Case requires verification before food enters supply chain."
        }

    elif status == "Unsafe":
        return {
            "compliance": "Non-Compliant",
            "rule": "Product should not enter the food supply chain."
        }

    # AMU
    elif status == "Normal":
        return {
            "compliance": "Compliant",
            "rule": "Antibiotic use is within recommended limits."
        }

    elif status == "Overuse":
        return {
            "compliance": "Review Required",
            "rule": "Treatment exceeded recommended duration."
        }

    elif status == "Overdose":
        return {
            "compliance": "Non-Compliant",
            "rule": "Dose exceeds the recommended limit."
        }

    return {
        "compliance": "Unknown",
        "rule": "Status could not be verified."
    }