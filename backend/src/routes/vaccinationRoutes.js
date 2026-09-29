const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/vaccinationController');

const router = express.Router();
router.use(requireAuth, requireRoles('Farmer', 'farmer'));
router.get('/summary', controller.getVaccinationSummary);
router.get('/', controller.listVaccinations);
router.post('/', controller.createVaccination);
router.get('/:id', controller.getVaccination);
router.delete('/:id', controller.deleteVaccination);
module.exports = router;
