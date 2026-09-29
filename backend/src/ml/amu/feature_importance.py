import joblib
import pandas as pd
import matplotlib.pyplot as plt

model = joblib.load("models/amu_model.pkl")

features = [
    "Animal_Type",
    "Drug",
    "Tissue",
    "Weight_Kg",
    "Recommended_Dose",
    "Given_Dose",
    "Treatment_Days",
    "Max_Treatment_Days"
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

print("AMU feature importance graph saved!")