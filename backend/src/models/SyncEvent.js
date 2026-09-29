const mongoose = require('mongoose');

const syncEventSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  clientSubmissionId: { type: String, required: true, trim: true, index: true },
  eventType: { type: String, required: true, trim: true, index: true },
  endpoint: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['PENDING', 'SYNCING', 'SYNCED', 'FAILED'], default: 'PENDING', index: true },
  requestHash: { type: String, trim: true, default: '' },
  canonicalType: { type: String, trim: true, default: '' },
  canonicalId: { type: String, trim: true, default: '', index: true },
  responseSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
  attempts: { type: Number, min: 0, default: 0 },
  lastError: { type: String, trim: true, default: '' },
  localTimestamp: { type: Date, default: null },
  gps: { type: mongoose.Schema.Types.Mixed, default: null },
  syncedAt: { type: Date, default: null },
}, { timestamps: true, minimize: false });

syncEventSchema.index({ user: 1, clientSubmissionId: 1 }, { unique: true });
syncEventSchema.index({ status: 1, updatedAt: -1 });

module.exports = mongoose.model('SyncEvent', syncEventSchema);
