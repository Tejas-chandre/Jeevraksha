cd D:\ML\backend
Get-Content src\server.js | Select-String "v2Routes|/api|routes"# JeevRaksha Final Real-Source Dataset v3

This dataset preserves the existing 22-column JeevRaksha ML schema.

## Records
- Total rows: 133
- Species represented: Buffalo, Cattle, Chicken, Goat, Poultry, Sheep
- Synthetic rows added: 0
- Fabricated clinical/IoT values added: 0

## Sources actually used
1. FAO EMPRES-i real animal-disease event records.
2. ICAR-NIVEDI EpiNet India March 2016 published state-wise disease/species surveillance occurrences.

## Important data handling
The NIVEDI rows are surveillance occurrence records, not individual-animal clinical records. Therefore age, symptoms, vaccination and IoT fields remain missing. They are not invented.

## Scope
The model input schema remains unchanged so the existing JeevRaksha backend and predictor can consume it.
