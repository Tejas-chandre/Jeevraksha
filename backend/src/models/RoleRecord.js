const mongoose = require('mongoose');

const roleRecordSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true, index: true },
    collection: { type: String, required: true, index: true },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

roleRecordSchema.index({ owner: 1, collection: 1, createdAt: -1 });

module.exports = mongoose.model('RoleRecord', roleRecordSchema);
