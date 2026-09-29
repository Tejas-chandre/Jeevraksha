
import pandas as pd
import random

random.seed(42)

amu = pd.read_csv("datasets/amu_master.csv")

weight_map = {
    "Cattle": (350, 550),
    "Buffalo": (400, 700),
    "Goat": (25, 70),
    "Sheep": (30, 80),
    "Chicken": (1, 4),
    "Fish": (1, 20)
}

rows = []

for _ in range(50000):   # 50,000 rows

    item = amu.sample(1).iloc[0]

    drug = item["Drug"]
    animal = item["Animal"]
    tissue = item["Tissue"]

    recommended = float(item["Recommended_Dose_ml_per_100kg"])
    max_days = int(item["Max_Treatment_Days"])

    wmin, wmax = weight_map.get(animal, (10, 100))
    weight = random.randint(wmin, wmax)

    # Calculate ideal dose according to animal weight
    ideal_dose = (weight / 100) * recommended

    # Generate dose around the ideal dose
    given_dose = round(
        random.uniform(ideal_dose * 0.4, ideal_dose * 1.6),
        2
    )

    treatment_days = random.randint(1, max_days + 5)

    # ---------------- AMU STATUS LOGIC ----------------

    # Very low dose = Underdose
    if given_dose < ideal_dose * 0.75:
        status = "Underdose"

    # High dose = Overdose
    elif given_dose > ideal_dose * 1.25:
        status = "Overdose"

    # Treatment duration exceeded = Overuse
    elif treatment_days > max_days:
        status = "Overuse"

    # Everything within acceptable range
    else:
        status = "Normal"

    # Small random variation
    if random.random() < 0.05:
        status = random.choice([
            "Normal",
            "Underdose",
            "Overdose",
            "Overuse"
        ])

    rows.append([
        drug,
        animal,
        tissue,
        weight,
        recommended,
        given_dose,
        treatment_days,
        max_days,
        status
    ])

df = pd.DataFrame(rows, columns=[
    "Drug",
    "Animal_Type",
    "Tissue",
    "Weight_Kg",
    "Recommended_Dose",
    "Given_Dose",
    "Treatment_Days",
    "Max_Treatment_Days",
    "AMU_Status"
])

df.to_csv("datasets/amu_dataset.csv", index=False)

print("50000-row AMU dataset created successfully!")
print("\nStatus distribution:")
print(df["AMU_Status"].value_counts())

