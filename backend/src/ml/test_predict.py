from predict import predict_mrl

doctor_prescription = {
    "animalType": "cow",
    "productType":"meat",
    "weightKg": 400,
    "drug": "Oxytetracycline",
    "doseMl": 1,
    "treatmentDays": 3,
    "prescriptionDate":"2026-08-20"
}

print(predict_mrl(doctor_prescription))