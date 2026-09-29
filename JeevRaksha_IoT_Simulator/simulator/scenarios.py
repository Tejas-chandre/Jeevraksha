def scenario_offsets(mode: str, step: int, species: str) -> dict:
    """Gradual telemetry patterns for simulation only; never a disease diagnosis."""
    mode = mode.lower()
    progress = min(step / 20.0, 1.0)

    if mode == "normal":
        return {"temperature": 0.03, "heart_rate": 1.0, "movement": 0.0}

    if mode == "warning":
        return {
            "temperature": 0.20 + 0.60 * progress,
            "heart_rate": 3.0 + 12.0 * progress,
            "movement": -5.0 - 20.0 * progress
        }

    if mode == "disease-like":
        return {
            "temperature": 0.40 + 1.20 * progress,
            "heart_rate": 6.0 + 25.0 * progress,
            "movement": -10.0 - 40.0 * progress
        }

    raise ValueError("Mode must be: normal, warning, or disease-like")
