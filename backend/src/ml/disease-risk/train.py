import json
import os
from datetime import datetime, timezone

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from sklearn.ensemble import RandomForestClassifier

BASE = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE)

DATASET_PATH = "datasets/disease_risk_dataset.csv"
MODEL_PATH = "models/disease_risk_model.pkl"
METADATA_PATH = "models/model_metadata.json"
RANDOM_STATE = 26128

df = pd.read_csv(DATASET_PATH)
if "disease" not in df.columns:
    raise ValueError("Dataset must contain a 'disease' target column.")

df = df.dropna(subset=["disease"]).copy()
X = df.drop(columns=["disease"])
y = df["disease"].astype(str)

categorical = ["species"]
numeric = [c for c in X.columns if c not in categorical]

preprocessor = ColumnTransformer([
    (
        "cat",
        Pipeline([
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore")),
        ]),
        categorical,
    ),
    (
        "num",
        SimpleImputer(strategy="median", add_indicator=True),
        numeric,
    ),
])

classifier = RandomForestClassifier(
    n_estimators=300,
    random_state=RANDOM_STATE,
    class_weight="balanced",
    min_samples_leaf=2,
    max_depth=18,
    n_jobs=-1,
)

model = Pipeline([
    ("preprocessor", preprocessor),
    ("classifier", classifier),
])

# The real-source dataset contains singleton disease classes and sparse clinical
# fields. A stratified holdout is therefore not statistically defensible.
# The release model is trained on all available real-source rows; no rows are
# duplicated or fabricated. Clinical performance metrics are intentionally not
# reported from this training run.
model.fit(X, y)

os.makedirs("models", exist_ok=True)
joblib.dump(model, MODEL_PATH)

params = classifier.get_params()
class_counts = y.value_counts().sort_index().to_dict()
metadata = {
    "modelName": "JeevRaksha Disease Risk Model",
    "version": "3.1.0-real-source-expanded",
    "status": "REAL_SOURCE_RESEARCH_DEMO",
    "algorithm": "RandomForestClassifier",
    "rows": int(len(df)),
    "features": list(X.columns),
    "species": sorted(X["species"].dropna().astype(str).unique().tolist()),
    "classes": list(model.named_steps["classifier"].classes_),
    "classCounts": {str(k): int(v) for k, v in class_counts.items()},
    "randomForestParameters": {
        "n_estimators": int(params["n_estimators"]),
        "min_samples_leaf": int(params["min_samples_leaf"]),
        "max_depth": params["max_depth"],
        "class_weight": params["class_weight"],
        "random_state": int(params["random_state"]),
    },
    "accuracy": None,
    "balancedAccuracy": None,
    "evaluationStatus": "trained_on_all_real_source_rows_no_holdout",
    "statisticalHoldoutStatus": "NOT_RELIABLE_WITH_CURRENT_LABEL_SPARSE_DATASET",
    "statisticalHoldoutReason": "Several disease classes have fewer than 2 observations and symptom fields are not reported in the real surveillance rows; a conventional stratified holdout would not provide a defensible clinical performance estimate.",
    "clinicalValidation": False,
    "syntheticRowsAdded": 0,
    "trainingDataStatus": "REAL_SOURCE_DATA",
    "symptomEvidenceLayer": "source-derived clinical knowledge; not individual animal observations",
    "trainedAtUtc": datetime.now(timezone.utc).isoformat(),
    "note": "Real disease-event and surveillance records were harmonized to the existing 22-column schema. Missing individual clinical/IoT fields remain missing. No synthetic rows were added.",
}
with open(METADATA_PATH, "w", encoding="utf-8") as f:
    json.dump(metadata, f, indent=2)

print(json.dumps({
    "status": "TRAINING_COMPLETE",
    "rows": len(df),
    "classes": len(model.named_steps["classifier"].classes_),
    "model": MODEL_PATH,
    "metadata": METADATA_PATH,
    "parameters": metadata["randomForestParameters"],
    "evaluationStatus": metadata["evaluationStatus"],
}, indent=2))
