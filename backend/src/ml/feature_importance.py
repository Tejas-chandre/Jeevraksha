import joblib
import pandas as pd
# pyrefly: ignore [missing-import]
import matplotlib.pyplot as plt

# Load model
model = joblib.load("models/mrl_model.pkl")

features = [
    "Animal_Type",
    "Weight_Kg",
    "Drug",
    "Dose_ml",
    "Days_Since_Last_Dose",
    "Withdrawal_Period",
    "MRL_Limit",
    "Residue_Level"
]

importance = model.feature_importances_

df = pd.DataFrame({
    "Feature": features,
    "Importance": importance
}).sort_values(by="Importance", ascending=False)

print(df)

plt.figure(figsize=(8,5))
plt.bar(df["Feature"], df["Importance"])
plt.xticks(rotation=45)
plt.tight_layout()
plt.savefig("models/feature_importance.png")

print("Feature importance graph saved!")