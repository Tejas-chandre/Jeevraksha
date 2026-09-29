from pathlib import Path
import pandas as pd


def main():
    base_dir = Path(__file__).resolve().parent / "dataset"

    all_files = sorted(
        file
        for file in base_dir.iterdir()
        if file.is_file()
        and file.suffix.lower() in {".xls", ".xlsx"}
        and not file.name.startswith("~$")
    )

    if not all_files:
        print("No Excel files found in dataset folder.")
        return

    df_list = []

    for file_path in all_files:
        print(f"Reading: {file_path.name}")

        raw = pd.read_excel(file_path, header=None)

        # The MDDS files contain:
        # Row 0: grouped headings
        # Row 1: actual column headings
        # Row 2 onward: data
        header = raw.iloc[1].tolist()
        data = raw.iloc[2:].copy()
        data.columns = header

        # Keep the required 2011 MDDS columns
        required = [
            "MDDS STC",
            "MDDS DTC",
            "MDDS Sub_DT",
            "MDDS PLCN",
            "MDDS NAME OF STATE, DISTRICT, SUB-DISTTS. & VILLAGES",
        ]

        missing = [col for col in required if col not in data.columns]

        if missing:
            print(f"Skipping {file_path.name}")
            print(f"Missing columns: {missing}")
            continue

        data = data[required]

        data.columns = [
            "MDDS STC",
            "MDDS DTC",
            "MDDS Sub_DT",
            "MDDS PLCN",
            "MDDS NAME OF STATE, DISTRICT, SUB-DISTTS. & VILLAGES",
        ]

        df_list.append(data)

    if not df_list:
        print("No compatible Census MDDS files found.")
        return

    combined_df = pd.concat(df_list, ignore_index=True)

    output_csv = base_dir.parent / "combined_all_states.csv"

    combined_df.to_csv(
        output_csv,
        index=False,
        encoding="utf-8-sig"
    )

    print("\n====================================")
    print(f"Files combined: {len(df_list)}")
    print(f"Total rows: {len(combined_df)}")
    print(f"Saved: {output_csv}")
    print("====================================")


if __name__ == "__main__":
    main()