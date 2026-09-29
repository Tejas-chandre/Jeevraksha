const mongoose = require('mongoose');

const telemetrySessionSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  animalId: { type: String, required: true, trim: true, index: true },
  deviceId: { type: String, required: true, trim: true, index: true },
  deviceName: { type: String, trim: true, default: '' },
  transport: { type: String, enum: ['BLUETOOTH', 'WIFI'], default: 'BLUETOOTH' },
  source: { type: String, enum: ['SIMULATOR', 'PHYSICAL'], default: 'SIMULATOR' },
  status: { type: String, enum: ['ACTIVE', 'STOPPED'], default: 'ACTIVE', index: true },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
  lastSeenAt: { type: Date, default: null },
}, { timestamps: true, minimize: false });

telemetrySessionSchema.index({ owner: 1, animalId: 1, status: 1 });
telemetrySessionSchema.index({ owner: 1, deviceId: 1, status: 1 });

module.exports = mongoose.model('TelemetrySession', telemetrySessionSchema);
