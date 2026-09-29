const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/laboratoryController');

const router = express.Router();
router.use(requireAuth);
router.use(requireRoles('Laboratory Officer', 'laboratory_officer', 'laboratory'));
router.get('/hydrate', controller.hydrate);
router.get('/records/:collection', controller.listRecords);
router.put('/records/:collection', controller.replaceRecords);
router.put('/profile', controller.saveProfile);

module.exports = router;
