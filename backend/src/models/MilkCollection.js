const mongoose = require('mongoose');

const milkCollectionSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', default: null, index: true },
  farmId: { type: String, trim: true, default: '', index: true },
  village: { type: String, trim: true, default: '', index: true },
  district: { type: String, trim: true, default: '', index: true },
  date: { type: Date, required: true, index: true },
  observedYield: { type: Number, min: 0, required: true },
  expectedYield: { type: Number, min: 0, default: null },
  residual: { type: Number, default: null },
  anomalyScore: { type: Number, default: 0 },
  persistenceDays: { type: Number, default: 0 },
  status: { type: String, enum: ['NORMAL', 'WATCH', 'ANOMALY'], default: 'NORMAL', index: true },
  reason: { type: String, trim: true, default: '' },
  weatherContext: { type: mongoose.Schema.Types.Mixed, default: {} },
  clientSubmissionId: { type: String, trim: true, default: '', index: true },
  isDemo: { type: Boolean, default: false, index: true },
}, { timestamps: true, minimize: false });

milkCollectionSchema.index({ farmId: 1, date: -1 });
milkCollectionSchema.index({ village: 1, date: -1 });
milkCollectionSchema.index({ owner: 1, clientSubmissionId: 1 }, { unique: true, sparse: true, partialFilterExpression: { clientSubmissionId: { $type: 'string', $ne: '' } } });

module.exports = mongoose.model('MilkCollection', milkCollectionSchema);
