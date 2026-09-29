const mongoose = require('mongoose');

const earlyWarningSchema = new mongoose.Schema({
  warningId: { type: String, required: true, unique: true, trim: true, index: true },
  type: { type: String, required: true, trim: true, index: true },
  level: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM', index: true },
  geography: {
    state: { type: String, trim: true, default: '', index: true },
    district: { type: String, trim: true, default: '', index: true },
    block: { type: String, trim: true, default: '', index: true },
    village: { type: String, trim: true, default: '', index: true },
  },
  metrics: { type: mongoose.Schema.Types.Mixed, default: {} },
  reasons: { type: [String], default: [] },
  status: { type: String, enum: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'], default: 'OPEN', index: true },
  investigationRecommended: { type: Boolean, default: true },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

module.exports = mongoose.model('EarlyWarning', earlyWarningSchema);
