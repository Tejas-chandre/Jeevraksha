const mongoose = require('mongoose');

const custodySchema = new mongoose.Schema({
  eventId: { type: String, required: true, trim: true },
  action: { type: String, required: true, trim: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  actorRole: { type: String, trim: true, default: '' },
  actorName: { type: String, trim: true, default: '' },
  location: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, default: '' },
  timestamp: { type: Date, required: true, default: Date.now },
}, { _id: false });

const sampleSchema = new mongoose.Schema({
  sampleId: { type: String, required: true, unique: true, trim: true, index: true, match: /^JR-\d{4}-\d{6}-S\d{2,}$/ },
  caseId: { type: String, required: true, trim: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animalId: { type: String, trim: true, default: '', index: true },
  species: { type: String, trim: true, default: '' },
  sampleType: { type: String, required: true, trim: true },
  status: { type: String, enum: ['REQUESTED', 'COLLECTED', 'IN_TRANSIT', 'RECEIVED', 'PROCESSING', 'REPORTED', 'REJECTED'], default: 'COLLECTED', index: true },
  collector: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  laboratory: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  collectionDate: { type: Date, required: true, default: Date.now, index: true },
  receivedAt: { type: Date, default: null },
  testRequired: { type: String, trim: true, default: '' },
  notes: { type: String, trim: true, maxlength: 3000, default: '' },
  custodyEvents: { type: [custodySchema], default: [] },
  labResultId: { type: String, trim: true, default: '', index: true },
  clientSubmissionId: { type: String, trim: true, default: '', index: true },
  isDemo: { type: Boolean, default: false, index: true },
  demoRunId: { type: String, trim: true, default: '', index: true },
}, { timestamps: true, minimize: false, optimisticConcurrency: true });

sampleSchema.index({ caseId: 1, createdAt: 1 });
sampleSchema.index({ laboratory: 1, status: 1, createdAt: -1 });
sampleSchema.index({ owner: 1, createdAt: -1 });
sampleSchema.index({ collector: 1, createdAt: -1 });
sampleSchema.index({ owner: 1, clientSubmissionId: 1 }, {
  unique: true,
  partialFilterExpression: { clientSubmissionId: { $type: 'string', $ne: '' } },
});

module.exports = mongoose.model('Sample', sampleSchema);
