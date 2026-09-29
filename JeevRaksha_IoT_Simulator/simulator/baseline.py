from dataclasses import dataclass

@dataclass
class MammalBaseline:
    temperature_c: float
    heart_rate_bpm: float
    movement_index: float

def calculate_mammal_deviations(current: dict, baseline: MammalBaseline) -> dict:
    return {
        "temperatureDeviation": round(current["temperature"] - baseline.temperature_c, 3),
        "heartRateDeviation": round(current["heartRate"] - baseline.heart_rate_bpm, 3),
        "movementDeviation": round(current["movement"] - baseline.movement_index, 3),
    }

def calculate_poultry_temperature_deviation(current_temperature: float, baseline_temperature: float) -> dict:
    return {
        "temperatureDeviation": round(current_temperature - baseline_temperature, 3)
    }
