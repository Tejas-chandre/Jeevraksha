const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const controller = require('../controllers/healthController');

const router = express.Router();
router.use(requireAuth);

router.post('/reports', controller.createHealthReport);
router.get('/records', controller.listHealthRecords);
router.get('/reports/:caseId', controller.getHealthReport);

module.exports = router;
