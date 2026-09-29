const mongoose = require('mongoose');

const assistanceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', default: null, index: true },

    animalRecordId: { type: String, trim: true, default: '' },
    animalId: { type: String, trim: true, required: true },
    animalName: { type: String, trim: true, default: '' },
    species: { type: String, trim: true, default: 'Livestock' },

    healthIssue: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    assistanceType: {
      type: String,
      enum: ['Farm Visit', 'Tele-Consultation', 'Nearby Professional'],
      required: true,
      index: true,
    },
    location: { type: String, trim: true, default: '' },
    locationDetails: { type: mongoose.Schema.Types.Mixed, default: {} },
    requestedDate: { type: Date, default: null, index: true },
    preferredTime: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, maxlength: 3000, default: '' },

    status: {
      type: String,
      enum: ['Pending', 'Assigned', 'Accepted', 'In Progress', 'Completed', 'Cancelled', 'Rejected'],
      default: 'Pending',
      index: true,
    },

    assignedProfessional: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assignedProfessionalName: { type: String, trim: true, default: '' },
    assignedProfessionalRole: { type: String, trim: true, default: '' },
    assignedProfessionalPhone: { type: String, trim: true, default: '' },

    emergency: { type: Boolean, default: false, index: true },
    assignmentNote: { type: String, trim: true, default: '' },
  },
  { timestamps: true, minimize: false }
);

assistanceSchema.index({ owner: 1, createdAt: -1 });
assistanceSchema.index({ assignedProfessional: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('VeterinaryAssistanceRequest', assistanceSchema);
