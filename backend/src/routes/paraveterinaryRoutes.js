const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/paraveterinaryController');

const router = express.Router();

router.use(requireAuth);
router.use(requireRoles('Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary'));

router.get('/hydrate', controller.hydrate);
router.get('/farmers', controller.listAssignedFarmers);
router.get('/farmers/:farmerId/animals', controller.listFarmerAnimals);
router.put('/farmers/:farmerId/assign', controller.assignFarmer);
router.delete('/farmers/:farmerId/assign', controller.unassignFarmer);
router.put('/cases/:caseId/accept', controller.assignCase);
router.get('/records/:collection', controller.listRecords);
router.put('/records/:collection', controller.replaceRecords);
router.put('/profile', controller.saveProfile);

module.exports = router;
