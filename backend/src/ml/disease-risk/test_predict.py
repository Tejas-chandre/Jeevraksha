from predict import predict_disease


# ============================================================
# JEEVRAKSHA - INTERACTIVE DISEASE RISK TEST
# ============================================================

# NOTE:
# This is a development/testing interface for the ML model.
# In the final application, these values will come from the
# Farmer UI, Backend, MongoDB, GIS and IoT services.


SUPPORTED_SPECIES = [
    "cattle",
    "buffalo",
    "goat",
    "sheep",
    "poultry"
]


SUPPORTED_SYMPTOMS = [
    "fever",
    "mouth lesion",
    "skin lesion",
    "cough",
    "diarrhea",
    "appetite loss",
    "nasal discharge",
    "lameness"
]


def ask_yes_no(question):
    while True:
        answer = input(question).strip().lower()

        if answer in ["yes", "y"]:
            return True

        if answer in ["no", "n"]:
            return False

        print("Please enter yes or no.")


def ask_positive_number(question, number_type=float):
    while True:
        try:
            value = number_type(input(question).strip())

            if value <= 0:
                print("Value must be greater than 0.")
                continue

            return value

        except ValueError:
            print("Please enter a valid number.")


def ask_non_negative_number(question, number_type=float):
    while True:
        try:
            value = number_type(input(question).strip())

            if value < 0:
                print("Value cannot be negative.")
                continue

            return value

        except ValueError:
            print("Please enter a valid number.")


def ask_species():
    print("\nSupported species:")

    for species in SUPPORTED_SPECIES:
        print(" -", species.title())

    while True:
        species = input("\nEnter species: ").strip().lower()

        if species in SUPPORTED_SPECIES:
            return species.title()

        print(
            "Invalid species. Please choose one from the "
            "supported list."
        )


def ask_symptoms():
    print("\nSupported symptoms:")

    for symptom in SUPPORTED_SYMPTOMS:
        print(" -", symptom)

    print(
        "\nEnter symptoms one by one."
    )

    print(
        "Type 'done' when you have finished."
    )

    symptoms = []

    while True:
        symptom = input("\nSymptom: ").strip().lower()

        if symptom == "done":
            break

        if symptom in SUPPORTED_SYMPTOMS:

            if symptom not in symptoms:
                symptoms.append(symptom)
                print("Added:", symptom)

            else:
                print("This symptom is already selected.")

        else:
            print(
                "That symptom is not in the supported list."
            )

    return symptoms


def calculate_mortality_rate(affected_animals, deaths):

    if affected_animals <= 0:
        return None

    return (deaths / affected_animals) * 100


def ask_animal_health_data():

    print("\n--- ANIMAL INFORMATION ---")

    species = ask_species()

    age_years = ask_positive_number(
        "Enter age (years): ",
        float
    )

    vaccinated = ask_yes_no(
        "Vaccinated? (yes/no): "
    )

    print("\n--- HEALTH INFORMATION ---")

    symptoms = ask_symptoms()

    affected_animals = ask_positive_number(
        "\nEnter number of affected animals: ",
        int
    )

    while True:

        deaths = ask_non_negative_number(
            "Enter number of deaths: ",
            int
        )

        if deaths <= affected_animals:
            break

        print(
            "Invalid data: deaths cannot be greater "
            "than affected animals."
        )

    mortality_rate = calculate_mortality_rate(
        affected_animals,
        deaths
    )

    return {
        "species": species,
        "ageYears": age_years,
        "vaccinated": vaccinated,
        "symptoms": symptoms,
        "mortalityCount": deaths,
        "affectedAnimals": affected_animals,
        "mortalityRate": mortality_rate
    }


def main():

    print("\n" + "=" * 64)

    print(
        "             JEEVRAKSHA"
    )

    print(
        "       DISEASE RISK ANALYSIS"
    )

    print("=" * 64)

    print(
        "\nThis test accepts field information and "
        "prepares it for the ML model."
    )

    # --------------------------------------------------------
    # FARMER / FIELD DATA
    # --------------------------------------------------------

    data = ask_animal_health_data()

    # --------------------------------------------------------
    # SYSTEM CALCULATED INFORMATION
    # --------------------------------------------------------

    print("\n--- SYSTEM-CALCULATED INFORMATION ---")

    print(
        "Affected animals :",
        data["affectedAnimals"]
    )

    print(
        "Deaths           :",
        data["mortalityCount"]
    )

    print(
        "Mortality rate   :",
        f"{data['mortalityRate']:.2f}%"
    )

    print(
        "\nRecent cases     : Backend / MongoDB"
    )

    print(
        "Nearby cases     : Backend / GIS"
    )

    print(
        "Animal baseline  : Backend / Historical data"
    )

    # --------------------------------------------------------
    # IoT
    # --------------------------------------------------------

    print("\n--- IoT ---")

    use_iot = ask_yes_no(
        "Use IoT telemetry for this analysis? (yes/no): "
    )

    telemetry = None
    baseline_deviations = None

    if use_iot:

        print(
            "\nIoT simulator will be connected in the "
            "next implementation step."
        )

        print(
            "For this test, no manual sensor values are "
            "required."
        )

        # Do NOT enter fake sensor values here.
        # The actual simulator will generate telemetry.

    # --------------------------------------------------------
    # CURRENT STANDALONE TEST VALUES
    # --------------------------------------------------------
    #
    # These two values belong to the backend and are NOT
    # farmer inputs.
    #
    # They will be populated from MongoDB/GIS during backend
    # integration.
    #
    # We deliberately do not ask the user to enter them.
    #

    recent_cases = 0
    nearby_cases = 0

    # --------------------------------------------------------
    # MODEL INPUT
    # --------------------------------------------------------

    model_data = {

        "species": data["species"],

        "ageYears": data["ageYears"],

        "vaccinated": data["vaccinated"],

        "symptoms": data["symptoms"],

        "mortalityCount": data["mortalityCount"],

        "recentCases": recent_cases,

        "nearbyCases": nearby_cases,

        "mortalityRate": data["mortalityRate"],

        "telemetry": telemetry,

        "baselineDeviations": baseline_deviations
    }

    # --------------------------------------------------------
    # ML ANALYSIS
    # --------------------------------------------------------

    print("\n")

    print("=" * 64)

    print(
        "                  ML ANALYSIS"
    )

    print("=" * 64)

    try:

        result = predict_disease(model_data)

    except Exception as error:

        print("\nML prediction failed.")

        print(
            "Error:",
            error
        )

        return

    # --------------------------------------------------------
    # RESULT
    # --------------------------------------------------------

    print(
        "\nPredicted Disease :",
        result.get(
            "predictedDisease",
            "N/A"
        )
    )

    print(
        "Risk Level        :",
        result.get(
            "risk",
            "N/A"
        )
    )

    confidence = result.get("confidence")

    if confidence is not None:

        print(
            "Confidence        :",
            f"{confidence * 100:.1f}%"
        )

    else:

        print(
            "Confidence        : N/A"
        )

    if result.get("telemetryAvailable"):

        print(
            "IoT Data          : AVAILABLE"
        )

    else:

        print(
            "IoT Data          : NOT AVAILABLE"
        )

    # --------------------------------------------------------
    # PROBABILITIES
    # --------------------------------------------------------

    print(
        "\nDisease Probabilities:"
    )

    probabilities = result.get(
        "probabilities",
        {}
    )

    for disease, probability in probabilities.items():

        print(
            f"  {disease:<22}"
            f"{probability * 100:.2f}%"
        )

    # --------------------------------------------------------
    # EXPLANATION
    # --------------------------------------------------------

    print("\n" + "-" * 64)

    print(
        "Mortality rate was calculated by the system."
    )

    print(
        "Recent cases will come from the backend database."
    )

    print(
        "Nearby cases will come from the GIS/geospatial layer."
    )

    print(
        "IoT telemetry will come from the IoT simulator/device."
    )

    print("-" * 64)

    print(
        "\nModel:",
        result.get(
            "model",
            "JeevRaksha Disease Risk Model"
        )
    )

    print(
        "Status:",
        result.get(
            "state",
            "UNKNOWN"
        )
    )

    print("\nIMPORTANT:")

    print(
        "The current ML model is a prototype."
    )

    print(
        "It must be retrained and validated using "
        "the actual veterinary dataset."
    )

    print(
        "Veterinary verification is required."
    )

    print("=" * 64)


if __name__ == "__main__":
    main()