# All India Villages API

A REST API exposing India's rural administrative hierarchy — **State → District → Sub-District → Village** — built from the Census 2011 Rural Directory dataset.

> **455,559 villages** · **5,327 sub-districts** · **493 districts** · **28 states**

Originally built as a Data Analyst Internship capstone at Bold Analytics. The raw dataset arrived as 35 separate state-wise Excel files; this project merges them into a unified dataset, cleans it, and exposes it through a queryable REST API.

---

## Features

- Full 4-level location hierarchy: State → District → Sub-District → Village
- Fast lookups via indexed SQLite (sub-second queries across 455K+ records)
- Nationwide village search by name
- Paginated village listings
- Auto-generated interactive API docs (Swagger UI)
- Clean handling of Census summary rows (state/district totals filtered out of hierarchy listings)

## Tech Stack

`Python` · `Pandas` · `FastAPI` · `SQLite` · `Uvicorn`

## Architecture / Pipeline

```
35 state-wise .xls files (raw Census data)
        │
        ▼
   combine.py            → merges all states into combined_all_states.csv
        │
        ▼
clean_and_build_db.py    → cleans data, drops junk columns/nulls,
                            filters summary rows, builds indexed SQLite DB
        │
        ▼
     main.py              → FastAPI app serving the data via REST endpoints
```

## Getting Started

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Merge raw state-wise Excel files (skip if you already have combined_all_states.csv)
python combine.py

# 3. Clean the data and build the SQLite database
python clean_and_build_db.py

# 4. Run the API
uvicorn main:app --reload
```

Interactive docs: **http://127.0.0.1:8000/docs**

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/stats` | Summary counts across the whole dataset |
| `GET` | `/states` | List all states |
| `GET` | `/states/{state}/districts` | List districts in a state |
| `GET` | `/districts/{state}/{district}/subdistricts` | List sub-districts in a district |
| `GET` | `/subdistricts/{state}/{district}/{subdistrict}/villages` | List villages in a sub-district *(paginated)* |
| `GET` | `/villages/search?q={name}` | Search villages by name, nationwide, optional state filter |

## Example Requests

```bash
curl "http://127.0.0.1:8000/states/KERALA/districts"
curl "http://127.0.0.1:8000/districts/KERALA/Kottayam/subdistricts"
curl "http://127.0.0.1:8000/subdistricts/KERALA/Kottayam/Meenachil/villages"
curl "http://127.0.0.1:8000/villages/search?q=Palai"
```

**Sample response** — `GET /stats`
```json
{
  "states": 28,
  "districts": 493,
  "sub_districts": 5327,
  "villages": 455559
}
```

## Data Notes

- Source: Census 2011 Rural Directory (state-wise MDDS location code files).
- The raw data contains summary rows at every level (e.g. a "district" row where the district name equals the state name, representing a state-wide total). These are filtered out of hierarchy endpoints so `/districts` returns only real districts, never state-level totals.
- `villages.db` (~75MB) and the raw dataset are excluded from version control — regenerate them locally via `combine.py` and `clean_and_build_db.py`.

## Project Structure

```
.
├── combine.py               # merges raw state-wise Excel files
├── clean_and_build_db.py    # cleans data, builds SQLite DB
├── main.py                  # FastAPI application
├── requirements.txt
└── README.md
```

## Author

**Joshwa Thomas** — [GitHub](https://github.com/joshwa569)
