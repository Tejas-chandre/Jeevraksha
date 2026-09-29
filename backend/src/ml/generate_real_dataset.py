import pandas as pd
import random

random.seed(42)

# Load Codex master table
codex = pd.read_csv("datasets/codex_mrl_master.csv")

rows = []

# Weight ranges for each animal
weight_map = {
    "Cattle": (350, 550),
    "Buffalo": (400, 700),
    "Goat": (25, 70),
    "Sheep": (30, 80),
    "Chicken": (1, 4),
    "Fish": (1, 20)
}

for _ in range(50000):  # 50,000 records

    item = codex.sample(1).iloc[0]

    drug = item["Drug"]
    animal = item["Animal"]
    tissue = item["Tissue"]
    withdrawal = int(item["Withdrawal_Days"])
    mrl = int(item["MRL_Value"])

    wmin, wmax = weight_map.get(animal, (10, 100))
    weight = random.randint(wmin, wmax)

    dose = random.randint(1, 15)
    days_since = random.randint(0, withdrawal + 8)

    if days_since > withdrawal:
        residue = random.randint(1, max(1, int(mrl * 0.8)))
        status = "Safe"

    elif days_since == withdrawal:
        residue = random.randint(
            max(1, int(mrl * 0.9)),
            max(2, int(mrl * 1.1))
        )
        status = "Warning"

    else:
        residue = random.randint(
            max(2, int(mrl * 1.2)),
            max(3, int(mrl * 3))
        )
        status = "Unsafe"

    # 5% realistic noise
    if random.random() < 0.05:
        status = random.choice(["Safe", "Warning", "Unsafe"])

    rows.append([
        drug,
        animal,
        tissue,
        weight,
        dose,
        days_since,
        withdrawal,
        mrl,
        residue,
        status
    ])

df = pd.DataFrame(rows, columns=[
    "Drug",
    "Animal_Type",
    "Tissue",
    "Weight_Kg",
    "Dose_ml",
    "Days_Since_Last_Dose",
    "Withdrawal_Period",
    "MRL_Limit",
    "Residue_Level",
    "Status"
])

df.to_csv("datasets/mrl_dataset.csv", index=False)

print("50000-row realistic Codex-based MRL dataset created successfully!")