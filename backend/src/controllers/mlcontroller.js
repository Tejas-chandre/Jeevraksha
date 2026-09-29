const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const runMRLModel = require("../ml/mrlRunner");
const runAMUModel = require("../ml/amuRunner");
const runDiseaseRiskModel = require("../ml/diseaseRiskRunner");
const foodSafetyService = require("../services/v2/foodSafetyService");
const treatmentService = require("../services/v2/treatmentService");

// In-memory fallback stores
const inMemoryAmuStore = [];
const inMemoryMrlStore = [];

// Load Codex CSV Reference Dataset
const codexPath = path.join(__dirname, "../ml/datasets/codex_mrl_master.csv");

function getCodexRecords() {
  try {
    if (!fs.existsSync(codexPath)) return [];
    const content = fs.readFileSync(codexPath, "utf-8");
    const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    const records = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cols.length >= 7) {
        records.push({
          drug: cols[0],
          animal: cols[1],
          tissue: cols[2],
          mrlValue: parseFloat(cols[3]),
          withdrawalDays: parseInt(cols[4], 10),
          unit: cols[5] || "µg/kg",
          source: cols[6] || "Codex",
        });
      }
    }
    return records;
  } catch (e) {
    console.error("Error reading codex_mrl_master.csv:", e);
    return [];
  }
}

function cleanText(val) {
  if (!val) return "";
  return String(val).replace(/\u00A0/g, " ").trim().toLowerCase();
}

function normalizeAnimal(animal) {
  const cleaned = cleanText(animal);
  const aliases = {
    cow: "Cattle",
    cattle: "Cattle",
    buffalo: "Buffalo",
    goat: "Goat",
    sheep: "Sheep",
    hen: "Chicken",
    chicken: "Chicken",
    poultry: "Chicken",
    fish: "Fish",
  };
  return aliases[cleaned] || (cleaned.charAt(0).toUpperCase() + cleaned.slice(1));
}

function normalizeTissue(tissue) {
  const cleaned = cleanText(tissue);
  const aliases = {
    milk: "Milk",
    meat: "Meat",
    egg: "Eggs",
    eggs: "Eggs",
  };
  return aliases[cleaned] || (cleaned.charAt(0).toUpperCase() + cleaned.slice(1));
}

function findReferenceRecord(drugInput, animalInput, tissueInput) {
  const records = getCodexRecords();
  const normDrug = cleanText(drugInput);
  const normAnimal = cleanText(normalizeAnimal(animalInput));
  const normTissue = cleanText(normalizeTissue(tissueInput));

  return records.find(
    (r) =>
      cleanText(r.drug) === normDrug &&
      cleanText(r.animal) === normAnimal &&
      cleanText(r.tissue) === normTissue
  );
}

// ===============================
// DISEASE-RISK ML PREDICTION
// ===============================

const predictDiseaseRisk = async (req, res) => {
  try {
    const result = await runDiseaseRiskModel(req.body || {});
    return res.status(200).json({
      success: true,
      type: 'DISEASE_RISK',
      prediction: result,
    });
  } catch (error) {
    console.error('DISEASE RISK MODEL ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Disease-risk prediction failed',
      error: error.message,
    });
  }
};

// ===============================
// MRL REFERENCE LOOKUP
// ===============================

const getMRLReference = async (req, res) => {
  try {
    const drug = req.query.drug || req.body.drug;
    const animal = req.query.animal || req.query.animalType || req.body.animal || req.body.animalType;
    const tissue = req.query.tissue || req.query.productType || req.body.tissue || req.body.productType;

    if (!drug || !animal || !tissue) {
      return res.status(400).json({
        success: false,
        found: false,
        message: "Drug, Animal, and Tissue are required for reference lookup.",
      });
    }

    const match = findReferenceRecord(drug, animal, tissue);

    if (!match) {
      return res.status(200).json({
        success: true,
        found: false,
        message: "No MRL reference found for this Drug, Animal and Tissue combination.",
      });
    }

    return res.status(200).json({
      success: true,
      found: true,
      data: match,
    });
  } catch (error) {
    console.error("MRL REFERENCE ERROR:", error);
    return res.status(500).json({
      success: false,
      found: false,
      message: "Error fetching MRL reference record",
      error: error.message,
    });
  }
};

const getAllMRLReferences = async (req, res) => {
  try {
    const records = getCodexRecords();
    const drugs = [...new Set(records.map((r) => r.drug))].sort();
    const animals = [...new Set(records.map((r) => r.animal))].sort();
    const tissues = [...new Set(records.map((r) => r.tissue))].sort();

    return res.status(200).json({
      success: true,
      count: records.length,
      records,
      drugs,
      animals,
      tissues,
    });
  } catch (error) {
    console.error("MRL REFERENCES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching MRL references dataset",
      error: error.message,
    });
  }
};

// ===============================
// MRL PREDICTION
// ===============================

const predictMRL = async (req, res) => {
  try {
    const result = await runMRLModel(req.body);

    if (result.error) {
      return res.status(400).json({
        success: false,
        ...result,
      });
    }

    return res.status(200).json({
      success: true,
      type: "MRL",
      prediction: result,
    });

  } catch (error) {
    console.error("MRL MODEL ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "MRL prediction failed",
      error: error.message,
    });
  }
};


// ===============================
// AMU PREDICTION
// ===============================

const predictAMU = async (req, res) => {
  try {
    const result = await runAMUModel(req.body);

    if (result.error) {
      return res.status(400).json({
        success: false,
        ...result,
      });
    }

    return res.status(200).json({
      success: true,
      type: "AMU",
      prediction: result,
    });

  } catch (error) {
    console.error("AMU MODEL ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "AMU prediction failed",
      error: error.message,
    });
  }
};

// ===============================
// VET ASSIGNED DATA & AMU WORKFLOW
// ===============================

const RoleRecord = require("../models/RoleRecord");

// Demo farmer/animal constants were removed. AMU/MRL workflows now use authenticated database records only.

const User = require("../models/User");
const Farm = require("../models/Farm");

const getVetRegion = (vet) => ({
  state: String(vet?.profile?.state || '').trim().toLowerCase(),
  district: String(vet?.profile?.district || '').trim().toLowerCase(),
  taluka: String(vet?.profile?.taluka || vet?.profile?.tehsil || vet?.profile?.block || '').trim().toLowerCase(),
  village: String(vet?.profile?.villageArea || vet?.profile?.village || '').trim().toLowerCase(),
});

const locationMatchesVet = (location, region) => {
  const state = String(location?.state || '').trim().toLowerCase();
  const district = String(location?.district || '').trim().toLowerCase();
  const taluka = String(location?.taluka || location?.tehsil || location?.block || '').trim().toLowerCase();
  const village = String(location?.village || location?.villageArea || '').trim().toLowerCase();

  if (region.village && village) return region.village === village && (!region.district || !district || region.district === district);
  if (region.taluka && taluka) return region.taluka === taluka && (!region.district || !district || region.district === district);
  if (region.district && district) return region.district === district;
  if (region.state && state) return region.state === state;
  return false;
};

const getAssignedFarmerIds = async (vetId) => {
  const ids = new Set();
  const id = String(vetId);

  const [assignedCases, assistance, profileAssigned] = await Promise.all([
    RoleRecord.find({ collection: 'health_reports', $or: [{ 'data.assignedVetId': id }, { 'data.assignedVeterinarianId': id }] }).select('owner').lean(),
    require('../models/VeterinaryAssistanceRequest').find({ assignedProfessional: vetId }).select('owner').lean(),
    User.find({
      role: { $in: ['Farmer', 'farmer'] },
      status: 'active',
      'profile.assignedVeterinarianIds': id,
    }).select('_id').lean(),
  ]);

  assignedCases.forEach((r) => r.owner && ids.add(String(r.owner)));
  assistance.forEach((r) => r.owner && ids.add(String(r.owner)));
  profileAssigned.forEach((r) => r._id && ids.add(String(r._id)));
  return ids;
};

const getAssignedFarmers = async (req, res) => {
  try {
    const region = getVetRegion(req.user);
    const explicitlyAssigned = await getAssignedFarmerIds(req.user._id);

    // A veterinarian sees farmers who are either explicitly assigned or have an
    // active farm inside the veterinarian's jurisdiction. We intentionally do
    // not use a demo farmer list here.
    const [mongoFarmers, roleFarms, mongooseFarms] = await Promise.all([
      User.find({ role: { $in: ['Farmer', 'farmer'] }, status: 'active' }).select('-passwordHash').lean(),
      RoleRecord.find({ collection: 'farm' }).lean(),
      Farm.find({ status: 'active' }).lean(),
    ]);

    const farmByOwner = new Map();
    const addFarm = (farm, ownerId) => {
      if (!ownerId || !farm) return;
      const key = String(ownerId);
      const list = farmByOwner.get(key) || [];
      list.push(farm);
      farmByOwner.set(key, list);
    };

    roleFarms.forEach((r) => addFarm(r.data || {}, r.owner));
    mongooseFarms.forEach((f) => addFarm(f, f.owner));

    const farmers = mongoFarmers.filter((farmer) => {
      const farmerId = String(farmer._id);
      if (explicitlyAssigned.has(farmerId)) return true;

      const profile = farmer.profile || {};
      if (locationMatchesVet(profile, region)) return true;
      const farms = farmByOwner.get(farmerId) || [];
      return farms.some((farm) => locationMatchesVet(farm, region));
    }).map((f) => {
      const profile = f.profile || {};
      const farms = farmByOwner.get(String(f._id)) || [];
      const selectedFarm = farms.find((farm) => locationMatchesVet(farm, region)) || farms[0] || {};
      return {
        id: f._id.toString(),
        farmerId: f._id.toString(),
        fullName: f.fullName,
        phone: f.mobile,
        village: profile.village || profile.villageArea || selectedFarm.village || '',
        district: profile.district || selectedFarm.district || '',
        state: profile.state || selectedFarm.state || '',
        farmId: selectedFarm._id?.toString?.() || profile.farmId || `FRM-${f._id.toString().slice(-4)}`,
        farmName: selectedFarm.farmName || profile.farmName || `${f.fullName}'s Farm`,
        assignedToVet: explicitlyAssigned.has(String(f._id)),
        farmCount: farms.length,
      };
    });

    return res.status(200).json({ success: true, farmers });
  } catch (error) {
    console.error('GET ASSIGNED FARMERS ERROR:', error);
    return res.status(500).json({ success: false, message: 'Unable to load registered/assigned farmers from MongoDB.' });
  }
};

const getFarmerAnimals = async (req, res) => {
  try {
    const { farmerId } = req.params;
    if (!mongoose.isValidObjectId(farmerId)) {
      return res.status(400).json({ success: false, message: 'Invalid farmer ID.' });
    }

    const farmer = await User.findOne({ _id: farmerId, role: { $in: ['Farmer', 'farmer'] }, status: 'active' }).select('_id fullName profile').lean();
    if (!farmer) return res.status(404).json({ success: false, message: 'Farmer was not found.' });

    const region = getVetRegion(req.user);
    const explicitlyAssigned = await getAssignedFarmerIds(req.user._id);
    const farmerFarms = await Farm.find({ owner: farmer._id, status: 'active' }).lean();
    const roleFarms = await RoleRecord.find({ owner: farmer._id, collection: 'farm' }).lean();
    const farmLocations = [...farmerFarms, ...roleFarms.map((r) => r.data || {})];
    const inJurisdiction = explicitlyAssigned.has(String(farmer._id)) || locationMatchesVet(farmer.profile || {}, region) || farmLocations.some((f) => locationMatchesVet(f, region));
    if (!inJurisdiction) return res.status(403).json({ success: false, message: 'This farmer is outside your assigned veterinary jurisdiction.' });

    const records = await RoleRecord.find({
      owner: farmer._id,
      collection: { $in: ['animals', 'livestock'] },
      'data.status': { $nin: ['deceased', 'Deceased'] },
      'data.healthStatus': { $nin: ['deceased', 'Deceased'] },
    }).sort({ createdAt: -1 }).lean();

    const animals = records.map((r) => {
      const d = r.data || {};
      return {
        id: r._id.toString(),
        animalId: d.animalId || d.id || d.tagNumber || d.billaNumber || d.tagId || r._id.toString(),
        tagNo: d.tagNumber || d.billaNumber || d.tagId || d.tagNo || '',
        name: d.name || '',
        species: d.species || d.category || d.animalType || 'Livestock',
        animalType: d.animalType || d.species || d.category || 'Livestock',
        breed: d.breed || '',
        age: d.age ?? '',
        sex: d.sex || d.gender || '',
        weightKg: Number(d.weightKg ?? d.weight ?? 0) || '',
        farmId: d.farmId || d.farm?._id || '',
        farmName: d.farmName || d.farm?.farmName || '',
        farmerId: String(farmer._id),
        farmerName: farmer.fullName,
        village: d.village || farmer.profile?.village || farmer.profile?.villageArea || '',
        district: d.district || farmer.profile?.district || '',
        state: d.state || farmer.profile?.state || '',
        healthStatus: d.healthStatus || d.status || 'Healthy',
      };
    });

    return res.status(200).json({ success: true, farmerId, farmerName: farmer.fullName, animals });
  } catch (error) {
    console.error('GET FARMER ANIMALS ERROR:', error);
    return res.status(500).json({ success: false, message: 'Unable to load farmer livestock from MongoDB.' });
  }
};

const getAnimalPrescriptions = async (req, res) => {
  try {
    const { animalId } = req.params;
    let prescriptions = [];
    if (req.user?._id) {
      const records = await RoleRecord.find({
        owner: req.user._id,
        collection: 'diagnoses'
      }).lean();
      prescriptions = records.map(r => r.data).filter(d => d.animalId === animalId);
    }
    return res.status(200).json({
      success: true,
      animalId,
      prescriptions,
    });
  } catch (error) {
    console.error("GET ANIMAL PRESCRIPTIONS ERROR:", error);
    return res.status(500).json({ success: false, message: "Error fetching animal prescriptions" });
  }
};

const AMU_MASTER_DATA = [
  { Animal: 'Cattle', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 7 },
  { Animal: 'Buffalo', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 7 },
  { Animal: 'Goat', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 5 },
  { Animal: 'Sheep', Drug: 'Oxytetracycline', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 2.0, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Oxytetracycline', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Fish', Drug: 'Oxytetracycline', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 10 },
  { Animal: 'Cattle', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Buffalo', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Goat', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Sheep', Drug: 'Benzylpenicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Benzylpenicillin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Cattle', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Buffalo', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Goat', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 3 },
  { Animal: 'Sheep', Drug: 'Enrofloxacin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 3 },
  { Animal: 'Chicken', Drug: 'Enrofloxacin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Fish', Drug: 'Enrofloxacin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.8, Max_Treatment_Days: 10 },
  { Animal: 'Cattle', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Buffalo', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Goat', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Sheep', Drug: 'Amoxicillin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Amoxicillin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Cattle', Drug: 'Florfenicol', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 7 },
  { Animal: 'Chicken', Drug: 'Florfenicol', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Fish', Drug: 'Florfenicol', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 10 },
  { Animal: 'Cattle', Drug: 'Tylosin', Tissue: 'Milk', Recommended_Dose_ml_per_100kg: 1.0, Max_Treatment_Days: 8 },
  { Animal: 'Chicken', Drug: 'Tylosin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 },
  { Animal: 'Chicken', Drug: 'Tiamulin', Tissue: 'Meat', Recommended_Dose_ml_per_100kg: 0.5, Max_Treatment_Days: 5 }
];

const getAMUOptions = async (req, res) => {
  try {
    const animals = ['Buffalo', 'Cattle', 'Chicken', 'Fish', 'Goat', 'Sheep'];
    const drugs = ['Amoxicillin', 'Benzylpenicillin', 'Enrofloxacin', 'Florfenicol', 'Oxytetracycline', 'Tiamulin', 'Tylosin'];
    return res.status(200).json({
      success: true,
      animals,
      drugs,
      amuMaster: AMU_MASTER_DATA,
    });
  } catch (error) {
    console.error("GET AMU OPTIONS ERROR:", error);
    return res.status(500).json({ success: false, message: "Error fetching AMU dataset options" });
  }
};

const assessAMU = async (req, res, next) => {
  try {
    const caseId = String(req.body?.caseId || '').trim();
    if (!/^JR-\d{4}-\d{6}$/.test(caseId)) {
      return res.status(400).json({ success: false, error: { code: 'CANONICAL_CASE_REQUIRED', message: 'A canonical JR Case ID is required for AMU assessment.' } });
    }

    const treatment = await treatmentService.createTreatment({
      actor: req.user,
      caseId,
      payload: {
        animalId: req.body?.animalId,
        animalType: req.body?.animalType,
        diagnosis: req.body?.diagnosis || 'Veterinary antimicrobial treatment',
        medication: req.body?.drug,
        antimicrobial: true,
        weightKg: req.body?.weightKg,
        doseMl: req.body?.doseMl,
        doseUnit: 'ml',
        durationDays: req.body?.treatmentDays,
        prescriptionDate: req.body?.prescriptionDate,
        route: req.body?.route || '',
        frequency: req.body?.frequency || '',
        notes: req.body?.notes || '',
      },
    });

    const amuRecord = {
      id: treatment.treatmentId,
      treatmentId: treatment.treatmentId,
      prescriptionId: treatment.prescriptionId,
      caseId: treatment.caseId,
      farmerId: treatment.farmerId,
      animalId: treatment.animalId,
      animalType: req.body?.animalType,
      weightKg: treatment.weightKg,
      drug: treatment.medicine,
      doseMl: treatment.doseMl,
      treatmentDays: treatment.treatmentDays,
      prescriptionDate: treatment.prescribedDate,
      veterinarianId: treatment.veterinarianId,
      ...(treatment.amuResult || {}),
    };
    const mrlRecord = treatment.mrlResult ? {
      id: `${treatment.treatmentId}-MRL`,
      treatmentId: treatment.treatmentId,
      prescriptionId: treatment.prescriptionId,
      caseId: treatment.caseId,
      farmerId: treatment.farmerId,
      animalId: treatment.animalId,
      animalType: req.body?.animalType,
      drug: treatment.medicine,
      ...(treatment.mrlResult || {}),
      withdrawalState: treatment.withdrawal?.state || 'INCONCLUSIVE',
      safeDate: treatment.withdrawal?.safeDate || null,
    } : null;

    return res.status(201).json({
      success: true,
      type: 'AMU',
      prediction: treatment.amuResult,
      amuRecord,
      mrlResult: treatment.mrlResult,
      mrlRecord,
      treatment,
      message: 'Treatment persisted on the canonical case with AMU/MRL assessment where supported.',
    });
  } catch (error) {
    if (next) return next(error);
    return res.status(error.statusCode || 500).json({
      success: false,
      error: { code: error.code || 'AMU_ASSESSMENT_FAILED', message: error.statusCode ? error.message : 'AMU assessment could not be completed.' },
    });
  }
};

const getAMUHistory = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const role = String(req.user.role || '').toLowerCase();
    const isFarmer = role.includes('farmer');
    const userIdStr = String(req.user._id);

    let query;

    if (isFarmer) {
      // STRICT: Farmer can see AMU only when data.farmerId is his/her ID.
      // Do not use farmer name as an ownership key.
      query = {
        collection: 'amu_records',
        'data.farmerId': userIdStr,
      };
    } else {
      // Veterinarian can see AMU records created by that veterinarian.
      query = {
        collection: 'amu_records',
        'data.veterinarianId': userIdStr,
      };
    }

    let history = [];

    try {
      const records = await RoleRecord.find(query)
        .sort({ createdAt: -1 })
        .lean();
      history = records.map((r) => r.data).filter(Boolean);
    } catch (dbErr) {
      console.warn('RoleRecord AMU lookup warning:', dbErr.message);
    }


    // Final safety filter for Farmer.
    if (isFarmer) {
      history = history.filter(
        (r) => r && String(r.farmerId) === userIdStr
      );
    }

    return res.status(200).json({
      success: true,
      records: history,
    });
  } catch (error) {
    console.error('GET AMU HISTORY ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching AMU assessment history',
    });
  }
};

const getFarmerMRLHistory = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    const role = String(req.user.role || '').toLowerCase();
    if (!role.includes('farmer')) {
      return res.status(403).json({
        success: false,
        message: 'Only farmers can access this MRL history.',
      });
    }

    const userIdStr = String(req.user._id);

    let records = [];
    try {
      const dbRecords = await RoleRecord.find({
        collection: 'mrl_records',
        'data.farmerId': userIdStr,
      })
        .sort({ createdAt: -1 })
        .lean();

      records = dbRecords.map((r) => r.data).filter(Boolean);
    } catch (dbErr) {
      console.warn('RoleRecord MRL lookup warning:', dbErr.message);
    }


    // Final farmer isolation check.
    records = records.filter(
      (r) => r && String(r.farmerId) === userIdStr
    );

    return res.status(200).json({
      success: true,
      records,
    });
  } catch (error) {
    console.error('GET FARMER MRL HISTORY ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Error fetching MRL history',
    });
  }
};

const getDealerMRLProcurement = async (req, res, next) => {
  try {
    const rows = await foodSafetyService.latestForDealer({ actor: req.user, district: req.query?.district, limit: req.query?.limit || 500 });
    const records = rows.map((d) => ({
      id: d.id,
      farmerId: d.farmerId,
      farmerName: d.farmerName,
      farmName: d.farmName,
      animalId: d.animalId,
      animalType: d.animalType,
      productType: d.productType,
      status: d.decision === 'SAFE' ? 'Safe' : d.decision === 'INCONCLUSIVE' ? 'Inconclusive' : 'Unsafe',
      collectionStatus: d.allowProcurement ? 'SAFE TO COLLECT' : 'DO NOT COLLECT',
      withdrawalPeriod: d.withdrawalPeriodDays,
      daysRemaining: d.daysRemaining,
      resumeDate: d.safeDate ? d.safeDate.slice(0, 10) : null,
      mrlLimit: d.mrlLimit,
      estimatedResidue: d.estimatedResidue,
      unit: d.unit,
      reason: d.reason,
      fssaiCompliance: d.allowProcurement ? 'Compliant' : d.decision === 'INCONCLUSIVE' ? 'Unverified' : 'Non-Compliant',
      drug: d.drug,
      prescriptionDate: d.prescriptionDate,
      caseId: d.caseId,
      treatmentId: d.treatmentId,
    }));
    return res.status(200).json({ success: true, records });
  } catch (error) {
    if (next) return next(error);
    return res.status(error.statusCode || 500).json({ success: false, message: error.statusCode ? error.message : 'Error fetching MRL procurement records' });
  }
};

module.exports = {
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
};