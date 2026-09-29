const mongoose = require('mongoose');

const refreshSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    deviceId: {
      type: String,
      required: true,
      index: true,
    },

    userAgent: {
      type: String,
      default: '',
    },

    ipAddress: {
      type: String,
      default: '',
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    replacedByTokenHash: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

// TTL index - automatically removes expired refresh sessions
refreshSessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

module.exports = mongoose.model('RefreshSession', refreshSessionSchema);    