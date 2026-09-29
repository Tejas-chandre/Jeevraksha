const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/veterinarianController');

const router = express.Router();

// All veterinarian routes require authentication and the Veterinarian role.
router.use(
  requireAuth,
  requireRoles('Veterinarian', 'veterinarian')
);

// Main veterinarian data hydration.
router.get('/hydrate', controller.hydrate);

// Farmer assignment management.
router.put('/farmers/:farmerId/assign', controller.assignFarmer);
router.delete('/farmers/:farmerId/assign', controller.unassignFarmer);

// Veterinary clinical data synchronization.
router.put('/clinical-records/mirror', controller.mirrorClinicalRecordsToFarmer);
router.put('/cases/sync', controller.syncCases);
router.get('/cases/:caseId/paraveterinary-options', controller.listParaveterinaryOptions);
router.put('/cases/:caseId/assign-paraveterinary', controller.assignCaseToParaveterinary);
router.get('/cases/:caseId/laboratory-options', controller.listLaboratoryOptions);

// Farmer veterinary-assistance requests.
router.get('/assistance', controller.listAssistance);
router.patch('/assistance/:id', controller.updateAssistance);

// NOTE:
// Profile updates are handled by the existing /api/auth/profile endpoint
// in this project. Do not reference controller.updateProfile here unless
// that endpoint is intentionally moved into this router.

module.exports = router;
