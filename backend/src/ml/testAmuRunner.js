const runAMUModel = require("./amuRunner");

const input = {
    animalType: "Cattle",
    productType: "Milk",
    weightKg: 450,
    drug: "Enrofloxacin",
    doseMl: 10,
    treatmentDays: 3
};

runAMUModel(input)
    .then((result) => {
        console.log("AMU ML RESULT:");
        console.log(result);
    })
    .catch((error) => {
        console.error("AMU ML ERROR:");
        console.error(error);
    });