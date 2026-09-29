const mongoose = require('mongoose');

const whatsAppConversationSchema = new mongoose.Schema({
  conversationId: { type: String, required: true, unique: true, trim: true, index: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  channelUserId: { type: String, trim: true, default: '', index: true },
  caseId: { type: String, trim: true, default: '', index: true },
  language: { type: String, enum: ['en', 'hi', 'mr'], default: 'en' },
  status: { type: String, enum: ['ACTIVE', 'CLOSED'], default: 'ACTIVE', index: true },
  lastMessageAt: { type: Date, default: Date.now, index: true },
  mode: { type: String, enum: ['SIMULATED', 'LIVE'], default: 'SIMULATED', index: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

whatsAppConversationSchema.index({ farmer: 1, status: 1, lastMessageAt: -1 });
module.exports = mongoose.model('WhatsAppConversation', whatsAppConversationSchema);
