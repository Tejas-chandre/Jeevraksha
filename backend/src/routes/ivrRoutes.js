const express = require('express');

const {
  saveAnimalType,
} = require('../controllers/ivrController');

const router = express.Router();

// Exotel Passthru sends GET request
router.get('/animal-type', saveAnimalType);

// Keep POST also for Postman testing
router.post('/animal-type', saveAnimalType);

module.exports = router;