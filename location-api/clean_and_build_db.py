import sqlite3
from pathlib import Path

import pandas as pd

RAW_CSV = Path(__file__).resolve().parent / "combined_all_states.csv"
DB_PATH = Path(__file__).resolve().parent / "villages.db"


def clean_name(value):
    if pd.isna(value):
        return ""
    return str(value).strip().rstrip("*").strip()


def clean_code(value, length):
    if pd.isna(value):
        return "0"

    value = str(value).strip()

    if value.endswith(".0"):
        value = value[:-2]

    value = value.zfill(length)

    return value


def main():
    print(f"Reading {RAW_CSV} ...")

    df = pd.read_csv(
        RAW_CSV,
        dtype=str,
        keep_default_na=False
    )

    required_columns = [
        "MDDS STC",
        "MDDS DTC",
        "MDDS Sub_DT",
        "MDDS PLCN",
        "MDDS NAME OF STATE, DISTRICT, SUB-DISTTS. & VILLAGES",
    ]

    missing = [
        column for column in required_columns
        if column not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Missing required columns: {missing}"
        )

    records = []

    current_state = ""
    current_district = ""
    current_subdistrict = ""

    current_state_code = ""
    current_district_code = ""
    current_subdistrict_code = ""

    for _, row in df.iterrows():

        state_code = clean_code(row["MDDS STC"], 2)
        district_code = clean_code(row["MDDS DTC"], 3)
        subdistrict_code = clean_code(row["MDDS Sub_DT"], 5)
        village_code = clean_code(row["MDDS PLCN"], 6)

        name = clean_name(
            row["MDDS NAME OF STATE, DISTRICT, SUB-DISTTS. & VILLAGES"]
        )

        # STATE
        if (
            district_code == "000"
            and subdistrict_code == "00000"
            and village_code == "000000"
        ):
            current_state = name
            current_state_code = state_code

            current_district = ""
            current_subdistrict = ""

            current_district_code = ""
            current_subdistrict_code = ""

            records.append({
                "state_code": current_state_code,
                "state_name": current_state,
                "district_code": "",
                "district_name": "",
                "subdistrict_code": "",
                "subdistrict_name": "",
                "village_code": "",
                "village_name": "",
                "is_village": False,
            })

        # DISTRICT
        elif (
            district_code != "000"
            and subdistrict_code == "00000"
            and village_code == "000000"
        ):
            current_district = name
            current_district_code = district_code

            current_subdistrict = ""
            current_subdistrict_code = ""

            records.append({
                "state_code": current_state_code,
                "state_name": current_state,
                "district_code": current_district_code,
                "district_name": current_district,
                "subdistrict_code": "",
                "subdistrict_name": "",
                "village_code": "",
                "village_name": "",
                "is_village": False,
            })

        # SUB-DISTRICT
        elif (
            subdistrict_code != "00000"
            and village_code == "000000"
        ):
            current_subdistrict = name
            current_subdistrict_code = subdistrict_code

            records.append({
                "state_code": current_state_code,
                "state_name": current_state,
                "district_code": current_district_code,
                "district_name": current_district,
                "subdistrict_code": current_subdistrict_code,
                "subdistrict_name": current_subdistrict,
                "village_code": "",
                "village_name": "",
                "is_village": False,
            })

        # VILLAGE
        elif village_code != "000000":
            # Census rural directory reserves 000001-799999 for villages.
            is_village = (
                village_code.isdigit()
                and 1 <= int(village_code) <= 799999
            )

            records.append({
                "state_code": current_state_code,
                "state_name": current_state,
                "district_code": current_district_code,
                "district_name": current_district,
                "subdistrict_code": current_subdistrict_code,
                "subdistrict_name": current_subdistrict,
                "village_code": village_code,
                "village_name": name,
                "is_village": is_village,
            })

    result = pd.DataFrame(records)

    result = result.drop_duplicates()

    print(f"Final row count: {len(result)}")
    print(f"States: {result['state_name'].replace('', pd.NA).nunique()}")
    print(
        f"Districts: "
        f"{result.loc[result['district_name'] != '', ['state_name', 'district_name']].drop_duplicates().shape[0]}"
    )
    print(
        f"Sub-districts: "
        f"{result.loc[result['subdistrict_name'] != '', ['state_name', 'district_name', 'subdistrict_name']].drop_duplicates().shape[0]}"
    )
    print(
        f"Village records: "
        f"{result['is_village'].sum()}"
    )

    print(f"Writing SQLite DB to {DB_PATH} ...")

    conn = sqlite3.connect(DB_PATH)

    result.to_sql(
        "locations",
        conn,
        if_exists="replace",
        index=False
    )

    cur = conn.cursor()

    cur.execute(
        "CREATE INDEX idx_state ON locations(state_name)"
    )

    cur.execute(
        "CREATE INDEX idx_district "
        "ON locations(state_name, district_name)"
    )

    cur.execute(
        "CREATE INDEX idx_subdistrict "
        "ON locations(state_name, district_name, subdistrict_name)"
    )

    cur.execute(
        "CREATE INDEX idx_village_name "
        "ON locations(village_name)"
    )

    conn.commit()
    conn.close()

    print("Done.")


if __name__ == "__main__":
    main()