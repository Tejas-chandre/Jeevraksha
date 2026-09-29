const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const controller = require('../controllers/notificationController');

const router = express.Router();
router.use(requireAuth);
router.get('/', controller.list);
router.patch('/read-all', controller.markAllRead);
router.patch('/:alertId/read', controller.markRead);
module.exports = router;
