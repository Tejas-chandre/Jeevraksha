const mongoose = require('mongoose');

const evidenceSchema = new mongoose.Schema({
  evidenceId: { type: String, required: true, unique: true, trim: true, index: true },
  gridFsFileId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  uploaderRole: { type: String, trim: true, default: '' },
  caseId: { type: String, trim: true, default: '', index: true },
  animalIds: { type: [String], default: [], index: true },
  type: { type: String, enum: ['IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'OTHER'], default: 'OTHER', index: true },
  mimeType: { type: String, trim: true, default: '' },
  originalName: { type: String, trim: true, default: '' },
  size: { type: Number, min: 0, default: 0 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  capturedAt: { type: Date, default: null },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

evidenceSchema.index({ caseId: 1, createdAt: -1 });
evidenceSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Evidence', evidenceSchema);
