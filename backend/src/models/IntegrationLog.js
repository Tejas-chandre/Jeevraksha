const mongoose = require('mongoose');

const integrationLogSchema = new mongoose.Schema({
  integration: { type: String, required: true, trim: true, index: true },
  direction: { type: String, enum: ['INBOUND', 'OUTBOUND'], required: true },
  status: { type: String, enum: ['SUCCESS', 'FAILED', 'SIMULATED'], required: true, index: true },
  requestId: { type: String, trim: true, default: '', index: true },
  externalId: { type: String, trim: true, default: '', index: true },
  canonicalType: { type: String, trim: true, default: '' },
  canonicalId: { type: String, trim: true, default: '', index: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  errorCode: { type: String, trim: true, default: '' },
  errorMessage: { type: String, trim: true, default: '' },
}, { timestamps: true, minimize: false });

integrationLogSchema.index({ integration: 1, createdAt: -1 });
module.exports = mongoose.model('IntegrationLog', integrationLogSchema);
