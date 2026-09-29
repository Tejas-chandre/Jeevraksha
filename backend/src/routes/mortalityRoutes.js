const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const controller = require('../controllers/mortalityController');

const router = express.Router();

router.use(requireAuth);

router.post('/reports', controller.createMortalityReport);
router.get('/reports', controller.listMortalityReports);
router.get('/reports/:reportId', controller.getMortalityReport);

module.exports = router;
