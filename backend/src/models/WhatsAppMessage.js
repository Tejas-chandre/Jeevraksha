const mongoose = require('mongoose');

const whatsAppMessageSchema = new mongoose.Schema({
  messageId: { type: String, required: true, unique: true, trim: true, index: true },
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'WhatsAppConversation', required: true, index: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  caseId: { type: String, trim: true, default: '', index: true },
  direction: { type: String, enum: ['INBOUND', 'OUTBOUND'], required: true, index: true },
  type: { type: String, enum: ['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'LOCATION', 'SYSTEM'], default: 'TEXT', index: true },
  text: { type: String, trim: true, maxlength: 10000, default: '' },
  evidenceId: { type: String, trim: true, default: '', index: true },
  location: { type: mongoose.Schema.Types.Mixed, default: null },
  clientSubmissionId: { type: String, trim: true, default: '', index: true },
  providerMessageId: { type: String, trim: true, default: '', index: true },
  mode: { type: String, enum: ['SIMULATED', 'LIVE'], default: 'SIMULATED' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

whatsAppMessageSchema.index({ conversation: 1, createdAt: 1 });
whatsAppMessageSchema.index({ farmer: 1, clientSubmissionId: 1 }, {
  unique: true,
  partialFilterExpression: { clientSubmissionId: { $type: 'string', $ne: '' } },
});

module.exports = mongoose.model('WhatsAppMessage', whatsAppMessageSchema);
