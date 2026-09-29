# MRL ML Module Contract

## Input from Backend

* animalType
* weightKg
* drug
* doseMl
* daysSinceLastDose
* withdrawalPeriod
* mrlLimit

## Output to Backend

* status (Safe / Warning / Unsafe)
* estimatedResidue
* riskScore

Backend only needs to call `predict_mrl(prescription)` and send the returned JSON to the frontend.
