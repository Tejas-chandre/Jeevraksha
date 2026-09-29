import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib

# Load dataset
data = pd.read_csv("datasets/mrl_dataset.csv")

# Encoders
animal_encoder = LabelEncoder()
drug_encoder = LabelEncoder()
tissue_encoder = LabelEncoder()
status_encoder = LabelEncoder()

# Encode text columns
data["Animal_Type"] = animal_encoder.fit_transform(data["Animal_Type"])
data["Drug"] = drug_encoder.fit_transform(data["Drug"])
data["Tissue"] = tissue_encoder.fit_transform(data["Tissue"])
data["Status"] = status_encoder.fit_transform(data["Status"])

# Features
X = data[[
    "Animal_Type",
    "Drug",
    "Tissue",
    "Weight_Kg",
    "Dose_ml",
    "Days_Since_Last_Dose",
    "Withdrawal_Period",
    "MRL_Limit",
    "Residue_Level"
]]

# Target
y = data["Status"]

# Train/Test Split
X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=0.2,
    random_state=42,
    stratify=y
)

# Train model
model = RandomForestClassifier(
    n_estimators=200,
    random_state=42
)

model.fit(X_train, y_train)

# Evaluate
y_pred = model.predict(X_test)

print(f"\nAccuracy: {accuracy_score(y_test, y_pred)*100:.2f}%")
print("\nClassification Report:")
print(classification_report(y_test, y_pred))

# Save everything
joblib.dump(model, "models/mrl_model.pkl")
joblib.dump(animal_encoder, "models/animal_encoder.pkl")
joblib.dump(drug_encoder, "models/drug_encoder.pkl")
joblib.dump(tissue_encoder, "models/tissue_encoder.pkl")
joblib.dump(status_encoder, "models/status_encoder.pkl")

print("\nMRL Model trained and saved successfully!")