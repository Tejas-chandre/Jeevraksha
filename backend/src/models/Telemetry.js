const mongoose = require('mongoose');

const telemetrySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animal: { type: mongoose.Schema.Types.ObjectId, ref: 'Animal', default: null, index: true },
  animalId: { type: String, required: true, trim: true, index: true },
  deviceId: { type: String, required: true, trim: true, index: true },
  timestamp: { type: Date, required: true, index: true },
  temperature: { type: Number, default: null },
  heartRate: { type: Number, default: null },
  movement: { type: Number, default: null },
  activity: { type: Number, default: null },
  rumination: { type: Number, default: null },
  feeding: { type: Number, default: null },
  environmentalTemperature: { type: Number, default: null },
  humidity: { type: Number, default: null },
  battery: { type: Number, default: null },
  deviceStatus: { type: String, trim: true, default: 'OK' },
  clientSubmissionId: { type: String, trim: true, default: '', index: true },
  source: { type: String, trim: true, default: 'IOT', index: true },
  isDemo: { type: Boolean, default: false, index: true },
  demoRunId: { type: String, trim: true, default: '', index: true },
}, { timestamps: true, minimize: false });

telemetrySchema.index({ animalId: 1, timestamp: -1 });
telemetrySchema.index({ deviceId: 1, timestamp: -1 });
telemetrySchema.index({ owner: 1, clientSubmissionId: 1 }, { unique: true, sparse: true, partialFilterExpression: { clientSubmissionId: { $type: 'string', $ne: '' } } });

module.exports = mongoose.model('Telemetry', telemetrySchema);
