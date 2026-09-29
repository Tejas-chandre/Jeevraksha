const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, trim: true, index: true },
  sequence: { type: Number, required: true, min: 0, default: 0 },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('Counter', counterSchema);
