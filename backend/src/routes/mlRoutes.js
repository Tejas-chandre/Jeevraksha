const express = require("express");

console.log("✅ ML ROUTES LOADED");

const { requireAuth } = require("../middleware/authMiddleware");
const { requireRoles } = require("../middleware/roleMiddleware");

const {
  predictDiseaseRisk,
  predictMRL,
  predictAMU,
  getMRLReference,
  getAllMRLReferences,
  getAssignedFarmers,
  getFarmerAnimals,
  getAnimalPrescriptions,
  getAMUOptions,
  assessAMU,
  getAMUHistory,
  getFarmerMRLHistory,
  getDealerMRLProcurement,
} = require("../controllers/mlcontroller");

const router = express.Router();


// ======================================================
// DISEASE-RISK ML
// ======================================================
router.post("/disease-risk", requireAuth, predictDiseaseRisk);


// ======================================================
// MRL REFERENCE LOOKUP APIs
// ======================================================

router.get("/mrl/reference", getMRLReference);
router.post("/mrl/reference", getMRLReference);
router.get("/mrl/references", getAllMRLReferences);


// ======================================================
// MRL PREDICTION APIs
// ======================================================

router.post("/mrl/predict", predictMRL);
router.post("/mrl", predictMRL);
router.get("/dealer/mrl-procurement", requireAuth, requireRoles("Dealer", "dealer"), getDealerMRLProcurement);
router.get("/dealer-mrl-procurement", requireAuth, requireRoles("Dealer", "dealer"), getDealerMRLProcurement);


// ======================================================
// AMU PREDICTION & WORKFLOW APIs
// ======================================================

router.get("/amu/options", getAMUOptions);
router.post("/amu/predict", predictAMU);
router.post("/amu", predictAMU);
router.post("/amu/assess", requireAuth, requireRoles("Veterinarian", "veterinarian"), assessAMU);
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return requireAuth(req, res, next);
  }
  next();
};

router.get("/amu/history", requireAuth, getAMUHistory);
router.get("/mrl/history", requireAuth, getFarmerMRLHistory);

router.get("/vet/assigned-farmers", requireAuth, requireRoles("Veterinarian", "veterinarian"), getAssignedFarmers);
router.get("/assigned-farmers", requireAuth, requireRoles("Veterinarian", "veterinarian"), getAssignedFarmers);
router.get("/vet/farmer-animals/:farmerId", requireAuth, requireRoles("Veterinarian", "veterinarian"), getFarmerAnimals);
router.get("/farmer-animals/:farmerId", requireAuth, requireRoles("Veterinarian", "veterinarian"), getFarmerAnimals);
router.get("/vet/animal-prescriptions/:animalId", requireAuth, requireRoles("Veterinarian", "veterinarian"), getAnimalPrescriptions);
router.get("/animal-prescriptions/:animalId", requireAuth, requireRoles("Veterinarian", "veterinarian"), getAnimalPrescriptions);


module.exports = router;