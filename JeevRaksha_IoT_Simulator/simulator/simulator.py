import json
import os
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

# Add the project root to Python's import path.
ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from baseline import (
    MammalBaseline,
    calculate_mammal_deviations,
)
from scenarios import scenario_offsets

from api.client import send_telemetry


CONFIG = ROOT / "config" / "species-baselines.json"

DEFAULT_API_URL = "http://localhost:5001/api/v2"


def load_config():
    return json.loads(CONFIG.read_text(encoding="utf-8"))


def clamp(value, low, high):
    return max(low, min(high, value))


def generate_reading(species, animal_id, device_id, mode, step, cfg):
    species_config = cfg["species"][species]
    timestamp = datetime.now(timezone.utc).isoformat()

    # ------------------------------------------------------------
    # POULTRY
    # Temperature sensor only.
    # ------------------------------------------------------------
    if species == "Poultry":
        offset = scenario_offsets(
            mode,
            step,
            species,
        )["temperature"]

        temperature = (
            species_config["temperature_c"]["baseline"]
            + offset
            + random.gauss(0, 0.04)
        )

        temperature = round(temperature, 2)

        return {
            "animalId": animal_id,
            "deviceId": device_id,
            "timestamp": timestamp,
            "temperature": temperature,
            "temperatureDeviation": round(
                temperature
                - species_config["temperature_c"]["baseline"],
                3,
            ),
            "telemetryAvailable": True,
            "availableSensors": ["temperature"],
            "simulationMode": mode,
        }

    # ------------------------------------------------------------
    # MAMMALS
    # Temperature + heart rate + movement.
    # ------------------------------------------------------------
    offsets = scenario_offsets(
        mode,
        step,
        species,
    )

    temperature = (
        species_config["temperature_c"]["baseline"]
        + offsets["temperature"]
        + random.gauss(0, 0.04)
    )

    heart_rate = (
        species_config["heart_rate_bpm"]["baseline"]
        + offsets["heart_rate"]
        + random.gauss(0, 1.5)
    )

    movement = (
        species_config["movement_index"]["baseline"]
        + offsets["movement"]
        + random.gauss(0, 2.0)
    )

    current = {
        "temperature": round(temperature, 2),
        "heartRate": round(heart_rate, 1),
        "movement": round(
            clamp(movement, 0, 100),
            1,
        ),
    }

    baseline = MammalBaseline(
        temperature_c=species_config["temperature_c"]["baseline"],
        heart_rate_bpm=species_config["heart_rate_bpm"]["baseline"],
        movement_index=species_config["movement_index"]["baseline"],
    )

    deviations = calculate_mammal_deviations(
        current,
        baseline,
    )

    return {
        "animalId": animal_id,
        "deviceId": device_id,
        "timestamp": timestamp,
        **current,
        **deviations,
        "telemetryAvailable": True,
        "availableSensors": [
            "temperature",
            "heartRate",
            "movement",
        ],
        "simulationMode": mode,
    }


def print_reading(reading, species):
    if species == "Poultry":
        print(
            f"[{reading['timestamp']}] "
            f"{reading['animalId']} | Poultry | "
            f"T={reading['temperature']:.2f} °C | "
            f"ΔT={reading['temperatureDeviation']:+.2f}"
        )
        return

    print(
        f"[{reading['timestamp']}] "
        f"{reading['animalId']} | {species} | "
        f"T={reading['temperature']:.2f} °C | "
        f"HR={reading['heartRate']:.1f} bpm | "
        f"Move={reading['movement']:.1f} | "
        f"ΔT={reading['temperatureDeviation']:+.2f} | "
        f"ΔHR={reading['heartRateDeviation']:+.1f} | "
        f"ΔMove={reading['movementDeviation']:+.1f}"
    )


def main():
    cfg = load_config()

    api_url = os.getenv(
        "JEEVRAKSHA_API_URL",
        DEFAULT_API_URL,
    )

    access_token = os.getenv(
        "JEEVRAKSHA_ACCESS_TOKEN",
        "",
    ).strip()

    print("=" * 70)
    print("                 JEEVRAKSHA IoT SENSOR SIMULATOR")
    print("=" * 70)

    print("\nBackend API:")
    print(f" - {api_url}/telemetry/ingest")

    print("\nSupported species:")

    for species in cfg["species"]:
        sensor_class = cfg["species"][species]["sensorClass"]

        measurements = cfg["sensorClasses"][
            sensor_class
        ]["measurements"]

        sensors = ", ".join(measurements)

        print(
            f" - {species}: {sensors}"
        )

    species = input(
        "\nEnter species: "
    ).strip().title()

    if species not in cfg["species"]:
        raise SystemExit(
            "Unsupported species."
        )

    animal_id = input(
        "Enter animal ID (e.g. COW-001): "
    ).strip()

    if not animal_id:
        animal_id = "SIM-001"

    device_id = input(
        "Enter reusable sensor ID (e.g. JR-SENSOR-001): "
    ).strip()

    if not device_id:
        device_id = "JR-SENSOR-001"

    print("\nSimulation modes:")
    print(" - normal")
    print(" - warning")
    print(" - disease-like")

    mode = input(
        "Enter mode: "
    ).strip().lower()

    if mode not in {
        "normal",
        "warning",
        "disease-like",
    }:
        raise SystemExit(
            "Invalid mode."
        )

    try:
        seconds = float(
            input(
                "Seconds between readings [1]: "
            ).strip()
            or "1"
        )

        count = int(
            input(
                "Number of readings [10]: "
            ).strip()
            or "10"
        )

    except ValueError:
        raise SystemExit(
            "Seconds and readings must be numeric."
        )

    if seconds < 0:
        raise SystemExit(
            "Seconds between readings cannot be negative."
        )

    if count < 1:
        raise SystemExit(
            "Number of readings must be at least 1."
        )

    if not access_token:
        print(
            "\nWARNING: JEEVRAKSHA_ACCESS_TOKEN "
            "is not set."
        )

        print(
            "The simulator will generate readings "
            "but will NOT send them to the backend."
        )

        send_to_backend = False

    else:
        send_to_backend = True

    print("\n------------------------------------------------------------")
    print("Reusable Sensor Assignment")
    print("------------------------------------------------------------")
    print(f"Animal : {animal_id}")
    print(f"Species: {species}")
    print(f"Sensor : {device_id}")
    print(f"Mode   : {mode}")
    print(
        f"Backend: "
        f"{'CONNECTED MODE' if send_to_backend else 'LOCAL SIMULATION MODE'}"
    )
    print("------------------------------------------------------------")

    print(
        "\nStarting simulator..."
        " Press Ctrl+C to stop.\n"
    )

    successful = 0
    failed = 0

    for step in range(count):
        reading = generate_reading(
            species=species,
            animal_id=animal_id,
            device_id=device_id,
            mode=mode,
            step=step,
            cfg=cfg,
        )

        print_reading(
            reading,
            species,
        )

        if send_to_backend:
            try:
                response = send_telemetry(
                    payload=reading,
                    base_url=api_url,
                    access_token=access_token,
                )

                successful += 1

                telemetry = response.get(
                    "telemetry",
                    {},
                )

                risk = response.get(
                    "risk"
                )

                print(
                    "  → Backend: telemetry stored"
                )

                if telemetry.get("_id"):
                    print(
                        f"  → Telemetry ID: "
                        f"{telemetry['_id']}"
                    )

                if risk:
                    print(
                        "  → Risk evaluation: "
                        f"{risk}"
                    )
                else:
                    print(
                        "  → Risk evaluation: "
                        "not triggered"
                    )

            except Exception as error:
                failed += 1

                print(
                    f"  → Backend ERROR: {error}"
                )

        if step < count - 1:
            time.sleep(seconds)

    print("\n============================================================")
    print("SIMULATION COMPLETE")
    print("============================================================")
    print(
        f"Readings generated: {count}"
    )

    if send_to_backend:
        print(
            f"Successfully sent : {successful}"
        )
        print(
            f"Failed to send     : {failed}"
        )

    print(
        "\nThe simulated sensor can now be removed "
        "from this animal and reused for another "
        "suspected/affected animal."
    )


if __name__ == "__main__":
    main()