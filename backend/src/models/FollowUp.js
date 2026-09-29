const mongoose = require('mongoose');

const followUpSchema = new mongoose.Schema({
  followUpId: { type: String, required: true, unique: true, trim: true, index: true },
  caseId: { type: String, required: true, trim: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animalId: { type: String, trim: true, default: '', index: true },
  assignedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  scheduledDate: { type: Date, required: true, index: true },
  status: { type: String, enum: ['ONGOING', 'RECOVERING', 'FAILED', 'RECOVERED'], default: 'ONGOING', index: true },
  symptoms: { type: [String], default: [] },
  treatmentResponse: { type: String, trim: true, default: '' },
  sensorChanges: { type: mongoose.Schema.Types.Mixed, default: {} },
  notes: { type: String, trim: true, maxlength: 5000, default: '' },
  evidenceIds: { type: [String], default: [] },
  outcome: { type: String, trim: true, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  completedAt: { type: Date, default: null },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

followUpSchema.index({ caseId: 1, scheduledDate: -1 });
followUpSchema.index({ assignedUser: 1, status: 1, scheduledDate: 1 });
followUpSchema.index({ owner: 1, scheduledDate: -1 });

module.exports = mongoose.model('FollowUp', followUpSchema);
