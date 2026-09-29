const mongoose = require('mongoose');

const CASE_STATUSES = [
  'REPORTED', 'TRIAGED', 'ASSIGNED', 'FIELD_REVIEW', 'SAMPLE_REQUESTED',
  'SAMPLE_COLLECTED', 'LAB_PENDING', 'LAB_RESULT', 'VERIFIED', 'CONTAINMENT',
  'TREATMENT', 'FOLLOW_UP', 'RECOVERED', 'CLOSED',
];

const timelineSchema = new mongoose.Schema({
  eventId: { type: String, required: true, trim: true },
  eventType: { type: String, required: true, trim: true },
  stage: { type: String, required: true, trim: true },
  status: { type: String, trim: true, default: '' },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  actorId: { type: String, trim: true, default: '' },
  actorRole: { type: String, trim: true, default: '' },
  objectType: { type: String, trim: true, default: '' },
  objectId: { type: String, trim: true, default: '' },
  sampleId: { type: String, trim: true, default: '' },
  details: { type: String, trim: true, default: '' },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  occurredAt: { type: Date, default: Date.now, required: true },
}, { _id: false, minimize: false });

const caseSchema = new mongoose.Schema({
  caseId: { type: String, required: true, unique: true, trim: true, index: true, match: /^JR-\d{4}-\d{6}$/ },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', default: null, index: true },
  farmId: { type: String, trim: true, default: '', index: true },
  animalIds: { type: [String], default: [], index: true },
  source: { type: String, enum: ['HEALTH_REPORT', 'MORTALITY', 'IVR', 'WHATSAPP', 'SENSOR', 'VETERINARY', 'OTHER'], required: true, index: true },
  sourceCollection: { type: String, trim: true, default: '' },
  sourceRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'RoleRecord', default: null, index: true },
  clientSubmissionId: { type: String, trim: true, default: '', index: true },
  status: { type: String, enum: CASE_STATUSES, default: 'REPORTED', required: true, index: true },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'INCONCLUSIVE', 'UNASSESSED'], default: 'UNASSESSED', index: true },
  latestRiskId: { type: String, trim: true, default: '', index: true },
  latestRiskScore: { type: Number, min: 0, max: 100, default: null },
  latestRiskConfidence: { type: Number, min: 0, max: 1, default: null },
  species: { type: String, trim: true, default: '', index: true },
  symptoms: { type: [String], default: [] },
  mortalityCount: { type: Number, min: 0, default: 0 },
  location: {
    type: { type: String, enum: ['Point'] },
    coordinates: { type: [Number], default: undefined },
  },
  geography: {
    state: { type: String, trim: true, default: '', index: true },
    district: { type: String, trim: true, default: '', index: true },
    block: { type: String, trim: true, default: '', index: true },
    village: { type: String, trim: true, default: '', index: true },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdByRole: { type: String, trim: true, default: '' },
  assignedVeterinarian: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  assignedParaveterinary: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  laboratoryIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  evidenceIds: { type: [String], default: [] },
  sampleIds: { type: [String], default: [] },
  labResultIds: { type: [String], default: [] },
  treatmentIds: { type: [String], default: [] },
  vaccinationIds: { type: [mongoose.Schema.Types.ObjectId], ref: 'Vaccination', default: [] },
  containmentZoneIds: { type: [String], default: [] },
  campaignIds: { type: [String], default: [] },
  followUpIds: { type: [String], default: [] },
  verification: {
    status: { type: String, enum: ['PENDING', 'VERIFIED', 'REJECTED', 'INCONCLUSIVE'], default: 'PENDING' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    reason: { type: String, trim: true, default: '' },
  },
  timeline: { type: [timelineSchema], default: [] },
  isDemo: { type: Boolean, default: false, index: true },
  demoRunId: { type: String, trim: true, default: '', index: true },
  closedAt: { type: Date, default: null },
}, { timestamps: true, minimize: false, optimisticConcurrency: true });

caseSchema.index({ owner: 1, createdAt: -1 });
caseSchema.index({ owner: 1, status: 1, createdAt: -1 });
caseSchema.index({ animalIds: 1, createdAt: -1 });
caseSchema.index({ farm: 1, createdAt: -1 });
caseSchema.index({ assignedVeterinarian: 1, status: 1, updatedAt: -1 });
caseSchema.index({ assignedParaveterinary: 1, status: 1, updatedAt: -1 });
caseSchema.index({ 'geography.district': 1, 'geography.block': 1, 'geography.village': 1, createdAt: -1 });
caseSchema.index({ location: '2dsphere' }, { sparse: true });
caseSchema.index({ owner: 1, clientSubmissionId: 1 }, {
  unique: true,
  partialFilterExpression: { clientSubmissionId: { $type: 'string', $ne: '' } },
});

module.exports = mongoose.model('Case', caseSchema);
module.exports.CASE_STATUSES = CASE_STATUSES;
