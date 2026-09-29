const mongoose = require('mongoose');

const treatmentSchema = new mongoose.Schema({
  treatmentId: { type: String, required: true, unique: true, trim: true, index: true },
  caseId: { type: String, required: true, trim: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animalId: { type: String, required: true, trim: true, index: true },
  veterinarian: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  diagnosisText: { type: String, trim: true, default: '' },
  prescriptionId: { type: String, trim: true, default: '', index: true },
  medication: { type: String, trim: true, required: true },
  antimicrobial: { type: Boolean, default: false, index: true },
  weightKg: { type: Number, min: 0, default: null },
  dose: { type: Number, min: 0, default: null },
  doseUnit: { type: String, trim: true, default: '' },
  frequency: { type: String, trim: true, default: '' },
  durationDays: { type: Number, min: 0, default: null },
  route: { type: String, trim: true, default: '' },
  startedAt: { type: Date, required: true, default: Date.now, index: true },
  endedAt: { type: Date, default: null },
  notes: { type: String, trim: true, maxlength: 5000, default: '' },
  status: { type: String, enum: ['ONGOING', 'COMPLETED', 'STOPPED'], default: 'ONGOING', index: true },
  amuResult: { type: mongoose.Schema.Types.Mixed, default: null },
  mrlResult: { type: mongoose.Schema.Types.Mixed, default: null },
  withdrawal: {
    productType: { type: String, trim: true, default: '' },
    withdrawalDays: { type: Number, min: 0, default: null },
    safeDate: { type: Date, default: null },
    state: { type: String, enum: ['', 'SAFE', 'WITHHOLD', 'INCONCLUSIVE'], default: '' },
    reason: { type: String, trim: true, default: '' },
  },
  sourceRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'RoleRecord', default: null },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

treatmentSchema.index({ owner: 1, animalId: 1, startedAt: -1 });
treatmentSchema.index({ caseId: 1, startedAt: -1 });
treatmentSchema.index({ veterinarian: 1, startedAt: -1 });

module.exports = mongoose.model('Treatment', treatmentSchema);
