const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema({
  campaignId: { type: String, required: true, unique: true, trim: true, index: true },
  diseaseId: { type: String, trim: true, default: '', index: true },
  diseaseName: { type: String, trim: true, required: true },
  targetSpecies: { type: [String], default: [] },
  targetGeography: {
    state: { type: String, trim: true, default: '', index: true },
    district: { type: String, trim: true, default: '', index: true },
    block: { type: String, trim: true, default: '', index: true },
    village: { type: String, trim: true, default: '', index: true },
  },
  startDate: { type: Date, required: true, index: true },
  endDate: { type: Date, required: true, index: true },
  targetPopulation: { type: Number, min: 0, default: 0 },
  assignedWorkers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  dosesAdministered: { type: Number, min: 0, default: 0 },
  coverage: { type: Number, min: 0, max: 100, default: 0 },
  status: { type: String, enum: ['PLANNED', 'ACTIVE', 'COMPLETED', 'CANCELLED'], default: 'PLANNED', index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  caseId: { type: String, trim: true, default: '', index: true },
  clusterId: { type: String, trim: true, default: '', index: true },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

campaignSchema.pre('save', function updateCoverage(next) {
  this.coverage = this.targetPopulation > 0 ? Math.min(100, (this.dosesAdministered / this.targetPopulation) * 100) : 0;
  next();
});

module.exports = mongoose.model('Campaign', campaignSchema);
