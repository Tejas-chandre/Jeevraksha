const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const controller = require('../controllers/dataController');

const router = express.Router();

router.use(requireAuth);
router.post('/hydrate', controller.hydrate);
router.post('/bundle', controller.bundle);
router.get('/:collection', controller.list);
router.post('/:collection', controller.create);
router.put('/:collection', controller.replace);
router.put('/:collection/single', controller.saveSingle);
router.delete('/:collection/:recordId', controller.remove);

module.exports = router;
