const mongoose = require('mongoose');

const labResultSchema = new mongoose.Schema({
  labResultId: { type: String, required: true, unique: true, trim: true, index: true },
  caseId: { type: String, required: true, trim: true, index: true },
  sampleId: { type: String, required: true, trim: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animalId: { type: String, trim: true, default: '', index: true },
  laboratory: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  outcome: { type: String, enum: ['POSITIVE', 'NEGATIVE', 'INCONCLUSIVE', 'PENDING'], required: true, index: true },
  result: { type: String, trim: true, default: '' },
  findings: { type: String, trim: true, maxlength: 5000, default: '' },
  testName: { type: String, trim: true, default: '' },
  method: { type: String, trim: true, default: '' },
  testedAt: { type: Date, required: true, default: Date.now, index: true },
  publishedAt: { type: Date, default: null },
  notes: { type: String, trim: true, maxlength: 3000, default: '' },
  modelAssisted: { type: Boolean, default: false },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

labResultSchema.index({ caseId: 1, testedAt: -1 });
labResultSchema.index({ laboratory: 1, testedAt: -1 });

module.exports = mongoose.model('LabResult', labResultSchema);
