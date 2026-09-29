const express = require('express');

const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');

const controller = require('../controllers/animalController');

const router = express.Router();

const VIEW_ROLES = [
  'Farmer', 'farmer',
  'Veterinarian', 'veterinarian',
  'Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary',
  'Laboratory Officer', 'laboratory_officer', 'laboratory',
  'Government Veterinary Authority', 'government_veterinary_authority', 'government', 'support_authority',
  'System Authority', 'system_authority', 'system', 'administrator',
];

const WRITE_ROLES = [
  'Farmer', 'farmer',
  'System Authority', 'system_authority', 'system', 'administrator',
];

// Get all animals (accessible to Farmer for own, or clinical/authority roles)
router.get('/', requireAuth, requireRoles(...VIEW_ROLES), controller.getAnimals);

// Get complete aggregated animal history across cases, treatments, vaccines, AMU/MRL, lab results
router.get('/:animalId/history', requireAuth, requireRoles(...VIEW_ROLES), controller.getAnimalHistory);

// Get one animal
router.get('/:animalId', requireAuth, requireRoles(...VIEW_ROLES), controller.getAnimal);

// Add animal
router.post('/', requireAuth, requireRoles(...WRITE_ROLES), controller.createAnimal);

// Update animal
router.put('/:animalId', requireAuth, requireRoles(...WRITE_ROLES), controller.updateAnimal);

// Delete animal
router.delete('/:animalId', requireAuth, requireRoles(...WRITE_ROLES), controller.deleteAnimal);

module.exports = router;