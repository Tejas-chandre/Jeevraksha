# JeevRaksha IoT Simulator

This is a separate, hardware-ready IoT simulator for JeevRaksha.

## Sensor design

### Cattle + Buffalo
One large-neck wearable sensor class:
- temperature
- heart rate
- movement

### Goat + Sheep
One smaller-neck wearable sensor class:
- temperature
- heart rate
- movement

### Poultry / Hen
A separate lightweight poultry temperature sensor:
- temperature only

Poultry telemetry intentionally does NOT include heart rate, movement, or their
derived baseline deviations in this project.

## Baseline deviations

For cattle, buffalo, goat and sheep, the software derives:
- temperatureDeviation
- heartRateDeviation
- movementDeviation

from the three measured values and the animal baseline.

For poultry, only temperatureDeviation is derived from temperature.

## Simulation modes

- normal
- warning
- disease-like

These are physiological simulation patterns for demonstrating the pipeline.
They are not disease diagnoses.

## Run

From this folder:

    python simulator/simulator.py

No third-party Python package is required.

## Hardware-ready architecture

Today:

    IoT simulator
         |
         v
    telemetry payload
         |
         v
    JeevRaksha backend
         |
         v
    existing ML disease-risk pipeline

Later:

    Physical sensor
         |
         v
    ESP32 / IoT controller
         |
         v
    HTTP or MQTT
         |
         v
    same JeevRaksha backend telemetry API
         |
         v
    existing ML pipeline

The simulator API client is intentionally a placeholder until the existing
backend telemetry endpoint is inspected. We will not create a duplicate API.

## Important design rule

The simulator must not invent a disease diagnosis. It only produces sensor
patterns. JeevRaksha uses these measurements as decision-support evidence, and
veterinary verification remains required.
