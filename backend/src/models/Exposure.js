const mongoose = require('mongoose');

const exposureSchema = new mongoose.Schema({
  exposureId: { type: String, required: true, unique: true, trim: true, index: true },
  source: {
    type: { type: String, enum: ['ANIMAL', 'FARM', 'CASE'], required: true },
    id: { type: String, required: true, trim: true },
    caseId: { type: String, trim: true, default: '' },
  },
  target: {
    type: { type: String, enum: ['ANIMAL', 'FARM', 'CASE'], required: true },
    id: { type: String, required: true, trim: true },
    caseId: { type: String, trim: true, default: '' },
  },
  relationshipType: { type: String, enum: ['SAME_FARM', 'PROXIMITY', 'ANIMAL_MOVEMENT', 'COMMON_SOURCE', 'SHARED_CONTACT', 'OTHER'], required: true, index: true },
  distanceKm: { type: Number, default: null },
  durationMinutes: { type: Number, default: null },
  transmissionRelevance: { type: Number, min: 0, max: 1, default: 0.5 },
  sourceRisk: { type: Number, min: 0, max: 100, default: 0 },
  exposureScore: { type: Number, min: 0, max: 100, default: 0, index: true },
  evidence: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ['POSSIBLE', 'REVIEWED', 'DISMISSED'], default: 'POSSIBLE', index: true },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

exposureSchema.index({ 'source.caseId': 1, 'target.caseId': 1 });

module.exports = mongoose.model('Exposure', exposureSchema);
