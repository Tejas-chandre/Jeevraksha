const express = require('express');

const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/farmController');

const router = express.Router();

router.use(requireAuth, requireRoles('Farmer', 'farmer'));

router.post('/', controller.createFarm);

router.get('/', controller.listFarms);

router.get('/:farmId', controller.getFarm);

router.put('/:farmId', controller.updateFarm);

router.delete('/:farmId', controller.deleteFarm);

module.exports = router;