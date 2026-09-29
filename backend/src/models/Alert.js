const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  alertId: { type: String, required: true, unique: true, trim: true, index: true },
  dedupeKey: { type: String, trim: true, default: '' },
  type: { type: String, required: true, trim: true, index: true },
  severity: { type: String, enum: ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'INFO', index: true },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  caseId: { type: String, trim: true, default: '', index: true },
  animalId: { type: String, trim: true, default: '', index: true },
  clusterId: { type: String, trim: true, default: '', index: true },
  entityType: { type: String, trim: true, default: '' },
  entityId: { type: String, trim: true, default: '' },
  recipientRole: { type: String, trim: true, default: '', index: true },
  recipientUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  geography: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'], default: 'OPEN', index: true },
  acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  acknowledgedAt: { type: Date, default: null },
  resolution: { type: String, trim: true, default: '' },
  slaMinutes: { type: Number, min: 0, default: null },
  escalationLevel: { type: Number, min: 0, default: 0 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

alertSchema.index({ recipientUser: 1, status: 1, createdAt: -1 });
alertSchema.index({ recipientRole: 1, status: 1, createdAt: -1 });
alertSchema.index({ caseId: 1, createdAt: -1 });
alertSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: 'string', $ne: '' } } });

module.exports = mongoose.model('Alert', alertSchema);
