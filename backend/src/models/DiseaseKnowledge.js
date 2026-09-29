const mongoose = require('mongoose');

const localizedSchema = new mongoose.Schema({
  en: { type: String, trim: true, default: '' },
  hi: { type: String, trim: true, default: '' },
  mr: { type: String, trim: true, default: '' },
}, { _id: false });

const diseaseKnowledgeSchema = new mongoose.Schema({
  diseaseId: { type: String, required: true, unique: true, trim: true, index: true },
  name: { type: localizedSchema, default: () => ({}) },
  species: { type: [String], default: [], index: true },
  symptoms: { type: [String], default: [], index: true },
  hallmarkSymptoms: { type: [String], default: [] },
  transmissionModes: { type: [String], default: [] },
  riskFactors: { type: [String], default: [] },
  seasonality: { type: localizedSchema, default: () => ({}) },
  urgency: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM', index: true },
  severity: { type: String, trim: true, default: 'UNKNOWN' },
  zoonotic: { type: Boolean, default: false, index: true },
  notifiable: { type: Boolean, default: false, index: true },
  prevention: { type: localizedSchema, default: () => ({}) },
  advisory: { type: localizedSchema, default: () => ({}) },
  symptomMappings: { type: mongoose.Schema.Types.Mixed, default: {} },
  version: { type: Number, default: 1 },
  validationStatus: { type: String, enum: ['DRAFT', 'REVIEWED', 'APPROVED'], default: 'DRAFT', index: true },
  sourceReference: { type: String, trim: true, default: '' },
  classificationNote: { type: String, trim: true, maxlength: 2000, default: '' },
  active: { type: Boolean, default: true, index: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true, minimize: false });

module.exports = mongoose.model('DiseaseKnowledge', diseaseKnowledgeSchema);
