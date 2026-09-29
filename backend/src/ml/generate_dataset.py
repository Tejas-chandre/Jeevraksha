import pandas as pd
import random

random.seed(42)

drugs = {
    "Oxytetracycline": {"withdrawal": 7},
    "Penicillin": {"withdrawal": 5},
    "Enrofloxacin": {"withdrawal": 5}
}

animals = [
    ("Cow", 350, 550),
    ("Goat", 25, 70),
    ("Buffalo", 400, 700)
]

rows = []

for _ in range(1000):
    animal, wmin, wmax = random.choice(animals)
    weight = random.randint(wmin, wmax)

    drug = random.choice(list(drugs.keys()))
    withdrawal = drugs[drug]["withdrawal"]

    dose = random.randint(1, 15)
    days_since = random.randint(0, 12)

    # New MRL Rule
    if days_since > withdrawal:
        status = "Safe"
    elif days_since == withdrawal:
        status = "Warning"
    else:
        status = "Unsafe"

    rows.append([
        animal,
        weight,
        drug,
        dose,
        days_since,
        withdrawal,
        status
    ])

df = pd.DataFrame(rows, columns=[
    "Animal_Type",
    "Weight_Kg",
    "Drug",
    "Dose_ml",
    "Days_Since_Last_Dose",
    "Withdrawal_Period",
    "Status"
])

df.to_csv("datasets/mrl_dataset.csv", index=False)

print("1000-row MRL dataset created successfully!")