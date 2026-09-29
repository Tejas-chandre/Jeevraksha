const mongoose = require('mongoose');

const containmentZoneSchema = new mongoose.Schema({
  zoneId: { type: String, required: true, unique: true, trim: true, index: true },
  caseId: { type: String, trim: true, default: '', index: true },
  clusterId: { type: String, trim: true, default: '', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  geography: {
    state: { type: String, trim: true, default: '', index: true },
    district: { type: String, trim: true, default: '', index: true },
    block: { type: String, trim: true, default: '', index: true },
    village: { type: String, trim: true, default: '', index: true },
  },
  geometry: { type: mongoose.Schema.Types.Mixed, default: null },
  startDate: { type: Date, required: true, index: true },
  endDate: { type: Date, default: null, index: true },
  reason: { type: String, required: true, trim: true },
  movementRestriction: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['ACTIVE', 'LIFTED', 'EXPIRED'], default: 'ACTIVE', index: true },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

containmentZoneSchema.index({ 'geography.district': 1, status: 1 });

module.exports = mongoose.model('ContainmentZone', containmentZoneSchema);
