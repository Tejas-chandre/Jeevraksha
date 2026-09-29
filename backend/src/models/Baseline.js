const mongoose = require('mongoose');

const baselineSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animal: { type: mongoose.Schema.Types.ObjectId, ref: 'Animal', default: null, index: true },
  animalId: { type: String, required: true, trim: true, index: true },
  signal: { type: String, required: true, trim: true, index: true },
  windowDays: { type: Number, required: true, default: 7 },
  sourceLevel: { type: String, enum: ['ANIMAL', 'FARM', 'SPECIES', 'DEFAULT'], required: true },
  stats: {
    mean: { type: Number, default: null },
    median: { type: Number, default: null },
    stdDev: { type: Number, default: null },
    min: { type: Number, default: null },
    max: { type: Number, default: null },
    count: { type: Number, default: 0 },
  },
  asOf: { type: Date, required: true, default: Date.now, index: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

baselineSchema.index({ owner: 1, animalId: 1, signal: 1, windowDays: 1, isDemo: 1 }, { unique: true });

module.exports = mongoose.model('Baseline', baselineSchema);
