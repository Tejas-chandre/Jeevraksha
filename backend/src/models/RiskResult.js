const mongoose = require('mongoose');

const riskResultSchema = new mongoose.Schema({
  riskId: { type: String, required: true, unique: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  caseId: { type: String, required: true, trim: true, index: true },
  animalId: { type: String, trim: true, default: '', index: true },
  farmId: { type: String, trim: true, default: '', index: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'INCONCLUSIVE'], required: true, index: true },
  confidence: { type: Number, required: true, min: 0, max: 1 },
  confidenceState: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'INCONCLUSIVE'], required: true },
  positiveEvidence: { type: [mongoose.Schema.Types.Mixed], default: [] },
  missingEvidence: { type: [String], default: [] },
  baselineDeviations: { type: [mongoose.Schema.Types.Mixed], default: [] },
  symptomMatches: { type: [mongoose.Schema.Types.Mixed], default: [] },
  diseaseCandidates: { type: [mongoose.Schema.Types.Mixed], default: [] },
  spatialEvidence: { type: [mongoose.Schema.Types.Mixed], default: [] },
  urgencyFactors: { type: [String], default: [] },
  safetyRuleTriggers: { type: [String], default: [] },
  contributingScores: { type: [mongoose.Schema.Types.Mixed], default: [] },
  recommendedNextAction: { type: String, trim: true, default: '' },
  modelSignals: { type: mongoose.Schema.Types.Mixed, default: {} },
  trigger: { type: String, trim: true, default: 'MANUAL' },
  verificationStatus: { type: String, enum: ['PENDING', 'VERIFIED', 'REJECTED', 'INCONCLUSIVE'], default: 'PENDING', index: true },
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null },
  verificationReason: { type: String, trim: true, default: '' },
  isDemo: { type: Boolean, default: false, index: true },
  demoRunId: { type: String, trim: true, default: '', index: true },
}, { timestamps: true, minimize: false });

riskResultSchema.index({ caseId: 1, createdAt: -1 });
riskResultSchema.index({ animalId: 1, createdAt: -1 });
riskResultSchema.index({ priority: 1, createdAt: -1 });

module.exports = mongoose.model('RiskResult', riskResultSchema);
