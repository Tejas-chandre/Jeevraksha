const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/systemController');

const router = express.Router();
router.use(requireAuth);
router.use(requireRoles('System Authority','system_authority','system','administrator'));
router.get('/overview', controller.overview);
router.get('/users', controller.listUsers);
router.patch('/users/:userId/status', controller.updateUserStatus);
router.get('/roles', controller.roles);
router.get('/monitoring', controller.monitoring);
router.get('/audit-logs', controller.auditLogs);
router.get('/settings', controller.getSettings);
router.put('/settings', controller.saveSettings);
module.exports = router;
