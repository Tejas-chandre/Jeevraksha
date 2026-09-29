const mongoose = require('mongoose');

const healthEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', default: null, index: true },
  farmId: { type: String, trim: true, default: '', index: true },
  animal: { type: mongoose.Schema.Types.ObjectId, ref: 'Animal', default: null, index: true },
  animalId: { type: String, trim: true, default: '', index: true },
  caseId: { type: String, trim: true, default: '', index: true },
  eventType: { type: String, required: true, trim: true, index: true },
  sourceChannel: { type: String, trim: true, default: 'WEB', index: true },
  symptoms: { type: [String], default: [] },
  severity: { type: String, trim: true, default: '' },
  status: { type: String, trim: true, default: 'RECORDED', index: true },
  payload: { type: mongoose.Schema.Types.Mixed, default: {} },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  actorRole: { type: String, trim: true, default: '' },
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
  clientSubmissionId: { type: String, trim: true, default: '', index: true },
  eventAt: { type: Date, required: true, default: Date.now, index: true },
  isDemo: { type: Boolean, default: false, index: true },
  demoRunId: { type: String, trim: true, default: '', index: true },
}, { timestamps: true, minimize: false });

healthEventSchema.index({ animalId: 1, eventAt: -1 });
healthEventSchema.index({ caseId: 1, eventAt: 1 });
healthEventSchema.index({ 'geography.district': 1, eventAt: -1 });
healthEventSchema.index({ location: '2dsphere' }, { sparse: true });
healthEventSchema.index({ owner: 1, clientSubmissionId: 1 }, { unique: true, sparse: true, partialFilterExpression: { clientSubmissionId: { $type: 'string', $ne: '' } } });

module.exports = mongoose.model('HealthEvent', healthEventSchema);
