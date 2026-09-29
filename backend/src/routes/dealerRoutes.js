const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/dealerController');

const router = express.Router();
router.use(requireAuth);
router.use(requireRoles('Dealer', 'dealer'));
router.get('/directory', controller.directory);
module.exports = router;
