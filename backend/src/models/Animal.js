const mongoose = require('mongoose');

const animalSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    farm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farm',
      required: true,
      index: true,
    },

    animalId: {
      type: String,
      required: true,
      trim: true,
    },

    tagNumber: {
      type: String,
      trim: true,
      default: '',
    },

    blockName: {
      type: String,
      trim: true,
      default: '',
    },

    blockId: {
      type: String,
      trim: true,
      default: '',
    },

    quantity: {
      type: Number,
      default: 1,
    },

    numberOfBirds: {
      type: Number,
      default: 0,
    },

    name: {
      type: String,
      trim: true,
      default: '',
    },

    species: {
      type: String,
      required: true,
      trim: true,
    },

    breed: {
      type: String,
      trim: true,
      default: '',
    },

    sex: {
      type: String,
      enum: ['Male', 'Female', 'Unknown'],
      default: 'Unknown',
    },

    dateOfBirth: {
      type: Date,
      default: null,
    },

    age: {
      type: Number,
      default: null,
    },

    color: {
      type: String,
      trim: true,
      default: '',
    },

    purpose: {
      type: String,
      trim: true,
      default: '',
    },

    weight: {
      type: Number,
      default: null,
    },

    weightUnit: {
      type: String,
      default: 'kg',
    },

    healthStatus: {
      type: String,
      enum: [
        'Healthy',
        'Under Observation',
        'Sick',
        'Critical',
        'Recovered',
        'Deceased',
      ],
      default: 'Healthy',
      index: true,
    },

    vaccinationStatus: {
      type: String,
      enum: [
        'Up to Date',
        'Due',
        'Overdue',
        'Not Vaccinated',
      ],
      default: 'Not Vaccinated',
    },

    status: {
      type: String,
      enum: ['active', 'inactive', 'sold', 'transferred', 'deceased'],
      default: 'active',
      index: true,
    },

    deviceIds: {
      type: [String],
      default: [],
      index: true,
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },

    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

animalSchema.index({ owner: 1, farm: 1 });
animalSchema.index({ owner: 1, animalId: 1 }, { unique: true });

module.exports = mongoose.model('Animal', animalSchema);