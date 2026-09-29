const mongoose = require('mongoose');

const vaccinationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    farm: { type: mongoose.Schema.Types.ObjectId, ref: 'Farm', default: null, index: true },

    animalRecordId: { type: String, required: true, trim: true, index: true },
    animalId: { type: String, required: true, trim: true },
    tagNumber: { type: String, trim: true, default: '' },
    animalName: { type: String, trim: true, default: '' },
    species: { type: String, required: true, trim: true },
    breed: { type: String, trim: true, default: '' },
    age: { type: String, trim: true, default: '' },
    gender: { type: String, trim: true, default: 'Unknown' },

    vaccineName: { type: String, required: true, trim: true, maxlength: 160 },
    date: { type: Date, required: true, index: true },
    nextDueDate: { type: Date, default: null, index: true },
    dose: { type: String, trim: true, default: '' },
    route: { type: String, trim: true, default: '' },
    batchNumber: { type: String, trim: true, default: '' },
    administeredBy: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },

    // Cross-role provenance. Existing Farmer-created records continue to work
    // without these optional fields; Vet/Para records can now be reconciled
    // into this same canonical vaccination collection without duplicates.
    caseId: { type: String, trim: true, default: '', index: true },
    sourceRole: { type: String, trim: true, default: '' },
    sourceRecordId: { type: String, trim: true, default: '', index: true },
    administeredByUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, minimize: false }
);

vaccinationSchema.index({ owner: 1, animalRecordId: 1, date: -1 });
vaccinationSchema.index({ owner: 1, nextDueDate: 1 });
vaccinationSchema.index({ owner: 1, sourceRole: 1, sourceRecordId: 1 }, { sparse: true });

module.exports = mongoose.model('Vaccination', vaccinationSchema);
