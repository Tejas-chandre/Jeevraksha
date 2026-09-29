const mongoose = require('mongoose');

const clusterSchema = new mongoose.Schema({
  clusterId: { type: String, required: true, unique: true, trim: true, index: true },
  centroid: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  radiusKm: { type: Number, required: true, default: 0 },
  caseIds: { type: [String], default: [], index: true },
  animalIds: { type: [String], default: [] },
  caseCount: { type: Number, default: 0 },
  uniqueAnimalCount: { type: Number, default: 0 },
  severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'LOW', index: true },
  firstSeen: { type: Date, required: true, index: true },
  lastSeen: { type: Date, required: true, index: true },
  relatedDiseaseCandidates: { type: [mongoose.Schema.Types.Mixed], default: [] },
  status: { type: String, enum: ['ACTIVE', 'MONITORING', 'RESOLVED'], default: 'ACTIVE', index: true },
  geography: {
    state: { type: String, trim: true, default: '', index: true },
    district: { type: String, trim: true, default: '', index: true },
    block: { type: String, trim: true, default: '', index: true },
    village: { type: String, trim: true, default: '', index: true },
  },
  timeWindowHours: { type: Number, default: 48 },
  isDemo: { type: Boolean, default: false, index: true },
  demoRunId: { type: String, trim: true, default: '', index: true },
}, { timestamps: true, minimize: false });

clusterSchema.index({ centroid: '2dsphere' });
clusterSchema.index({ 'geography.district': 1, status: 1, lastSeen: -1 });

module.exports = mongoose.model('Cluster', clusterSchema);
