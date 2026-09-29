const mongoose = require('mongoose');

const farmSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    farmName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    state: {
      type: String,
      trim: true,
      default: '',
    },

    district: {
      type: String,
      trim: true,
      default: '',
    },

    block: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },

    blockId: {
      type: String,
      trim: true,
      default: '',
    },

    village: {
      type: String,
      trim: true,
      default: '',
    },

    address: {
      type: String,
      trim: true,
      default: '',
    },

    pinCode: {
      type: String,
      trim: true,
      default: '',
    },

    latitude: {
      type: Number,
      default: null,
    },

    longitude: {
      type: Number,
      default: null,
    },

    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number], default: undefined },
    },

    isDemo: { type: Boolean, default: false, index: true },

    livestockTypes: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

farmSchema.index({ owner: 1, status: 1 });
farmSchema.index({ district: 1, block: 1, village: 1 });
farmSchema.index({ location: '2dsphere' }, { sparse: true });

module.exports = mongoose.model('Farm', farmSchema);