const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireRoles } = require('../middleware/roleMiddleware');
const controller = require('../controllers/veterinaryAssistanceController');

const router = express.Router();
router.use(requireAuth, requireRoles('Farmer', 'farmer'));

router.get('/professionals', controller.listProfessionals);
router.get('/my-private-vet', controller.getMyPrivateVet);
router.post('/assign-private-vet', controller.assignPrivateVet);
router.post('/unassign-private-vet', controller.unassignPrivateVet);
router.post('/emergency', controller.triggerEmergency);
router.get('/', controller.listRequests);
router.post('/', controller.createRequest);
router.get('/:id', controller.getRequest);
router.patch('/:id/cancel', controller.cancelRequest);

module.exports = router;
