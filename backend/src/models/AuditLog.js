const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  auditId: { type: String, required: true, unique: true, trim: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  actorRole: { type: String, trim: true, default: '', index: true },
  actorName: { type: String, trim: true, default: '' },
  action: { type: String, required: true, trim: true, index: true },
  objectType: { type: String, trim: true, default: '', index: true },
  objectId: { type: String, trim: true, default: '', index: true },
  caseId: { type: String, trim: true, default: '', index: true },
  source: { type: String, trim: true, default: 'JeevRaksha' },
  result: { type: String, enum: ['SUCCESS', 'FAILURE'], default: 'SUCCESS', index: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  requestId: { type: String, trim: true, default: '', index: true },
  ipHash: { type: String, trim: true, default: '' },
}, { timestamps: true, minimize: false });

auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ caseId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
