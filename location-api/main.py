"""
main.py — All India Villages API

A REST API exposing India's Census 2011 rural administrative hierarchy:
State -> District -> Sub-District -> Village.

Run locally:
    uvicorn main:app --reload

Docs:
    http://127.0.0.1:8000/docs
"""
import sqlite3
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

DB_PATH = Path(__file__).resolve().parent / "villages.db"

app = FastAPI(
    title="All India Villages API",
    description=(
        "Browse India's rural administrative hierarchy — States, Districts, "
        "Sub-Districts, and Villages — sourced from the Census 2011 Rural Directory."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def rows_to_dicts(rows):
    return [dict(r) for r in rows]


@app.get("/", tags=["Meta"])
def root():
    return {
        "name": "All India Villages API",
        "endpoints": [
            "/states",
            "/states/{state_name}/districts",
            "/districts/{state_name}/{district_name}/subdistricts",
            "/subdistricts/{state_name}/{district_name}/{subdistrict_name}/villages",
            "/villages/search?q=",
            "/stats",
        ],
    }


@app.get("/stats", tags=["Meta"])
def stats():
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("SELECT COUNT(DISTINCT state_name) FROM locations")
    n_states = cur.fetchone()[0]
    cur.execute("SELECT COUNT(DISTINCT state_name || district_name) FROM locations")
    n_districts = cur.fetchone()[0]
    cur.execute(
        "SELECT COUNT(DISTINCT state_name || district_name || subdistrict_name) FROM locations"
    )
    n_subdistricts = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM locations WHERE is_village = 1")
    n_villages = cur.fetchone()[0]
    conn.close()
    return {
        "states": n_states,
        "districts": n_districts,
        "sub_districts": n_subdistricts,
        "villages": n_villages,
    }


@app.get("/states", tags=["Hierarchy"])
def list_states():
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "SELECT DISTINCT state_code, state_name FROM locations ORDER BY state_name"
    )
    result = rows_to_dicts(cur.fetchall())
    conn.close()
    return {"count": len(result), "states": result}


@app.get("/states/{state_name}/districts", tags=["Hierarchy"])
def list_districts(state_name: str):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """SELECT DISTINCT district_code, district_name FROM locations
           WHERE UPPER(state_name) = UPPER(?) AND UPPER(district_name) != UPPER(state_name)
           ORDER BY district_name""",
        (state_name,),
    )
    result = rows_to_dicts(cur.fetchall())
    conn.close()
    if not result:
        raise HTTPException(status_code=404, detail=f"State '{state_name}' not found")
    return {"state": state_name, "count": len(result), "districts": result}


@app.get("/districts/{state_name}/{district_name}/subdistricts", tags=["Hierarchy"])
def list_subdistricts(state_name: str, district_name: str):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """SELECT DISTINCT subdistrict_code, subdistrict_name FROM locations
           WHERE UPPER(state_name) = UPPER(?) AND UPPER(district_name) = UPPER(?)
           AND UPPER(subdistrict_name) != UPPER(district_name)
           ORDER BY subdistrict_name""",
        (state_name, district_name),
    )
    result = rows_to_dicts(cur.fetchall())
    conn.close()
    if not result:
        raise HTTPException(
            status_code=404,
            detail=f"District '{district_name}' not found in state '{state_name}'",
        )
    return {
        "state": state_name,
        "district": district_name,
        "count": len(result),
        "subdistricts": result,
    }


@app.get(
    "/subdistricts/{state_name}/{district_name}/{subdistrict_name}/villages",
    tags=["Hierarchy"],
)
def list_villages(
    state_name: str,
    district_name: str,
    subdistrict_name: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=500),
):
    conn = get_conn()
    cur = conn.cursor()
    offset = (page - 1) * page_size
    cur.execute(
        """SELECT village_code, village_name FROM locations
           WHERE UPPER(state_name) = UPPER(?) AND UPPER(district_name) = UPPER(?)
           AND UPPER(subdistrict_name) = UPPER(?) AND is_village = 1
           ORDER BY village_name LIMIT ? OFFSET ?""",
        (state_name, district_name, subdistrict_name, page_size, offset),
    )
    result = rows_to_dicts(cur.fetchall())

    cur.execute(
        """SELECT COUNT(*) FROM locations
           WHERE UPPER(state_name) = UPPER(?) AND UPPER(district_name) = UPPER(?)
           AND UPPER(subdistrict_name) = UPPER(?) AND is_village = 1""",
        (state_name, district_name, subdistrict_name),
    )
    total = cur.fetchone()[0]
    conn.close()

    if total == 0:
        raise HTTPException(status_code=404, detail="Sub-district not found or has no villages")

    return {
        "state": state_name,
        "district": district_name,
        "subdistrict": subdistrict_name,
        "page": page,
        "page_size": page_size,
        "total_villages": total,
        "villages": result,
    }


@app.get("/villages/search", tags=["Search"])
def search_villages(
    q: str = Query(..., min_length=2, description="Village name to search for"),
    state_name: Optional[str] = Query(None, description="Optionally filter by state"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=500),
):
    conn = get_conn()
    cur = conn.cursor()
    offset = (page - 1) * page_size

    base_query = """SELECT state_name, district_name, subdistrict_name,
                            village_code, village_name FROM locations
                     WHERE is_village = 1 AND village_name LIKE ?"""
    params = [f"%{q}%"]

    if state_name:
        base_query += " AND UPPER(state_name) = UPPER(?)"
        params.append(state_name)

    count_query = base_query.replace(
        "SELECT state_name, district_name, subdistrict_name,\n                            village_code, village_name FROM locations",
        "SELECT COUNT(*) FROM locations",
    )
    cur.execute(count_query, params)
    total = cur.fetchone()[0]

    base_query += " ORDER BY village_name LIMIT ? OFFSET ?"
    params += [page_size, offset]
    cur.execute(base_query, params)
    result = rows_to_dicts(cur.fetchall())
    conn.close()

    return {
        "query": q,
        "page": page,
        "page_size": page_size,
        "total_matches": total,
        "results": result,
    }
