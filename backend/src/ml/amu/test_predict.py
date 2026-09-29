from predict import predict_amu

doctor_prescription = {
    "animalType": "poultry",
    "weightKg": 4,
    "drug": "Oxytetracycline",
    "doseMl": 5,
    "treatmentDays": 8
}

print(predict_amu(doctor_prescription))