const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  notificationId: { type: String, required: true, unique: true, trim: true, index: true },
  notificationKey: { type: String, trim: true, default: '', index: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  recipientRole: { type: String, trim: true, default: '', index: true },
  type: { type: String, required: true, trim: true, index: true },
  severity: { type: String, enum: ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'INFO', index: true },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  caseId: { type: String, trim: true, default: '', index: true },
  sampleId: { type: String, trim: true, default: '', index: true },
  entityType: { type: String, trim: true, default: '' },
  entityId: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['UNREAD', 'READ'], default: 'UNREAD', index: true },
  readAt: { type: Date, default: null },
  deliveryState: { type: String, enum: ['IN_APP', 'QUEUED', 'SENT', 'FAILED'], default: 'IN_APP', index: true },
  deliveryChannels: { type: [String], default: ['IN_APP'] },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

notificationSchema.index({ recipient: 1, status: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, notificationKey: 1 }, {
  unique: true,
  partialFilterExpression: { notificationKey: { $type: 'string', $ne: '' } },
});

module.exports = mongoose.model('Notification', notificationSchema);
