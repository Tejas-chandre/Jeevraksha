const mongoose = require('mongoose');

const otpChallengeSchema = new mongoose.Schema(
  {
    mobile: {
      type: String,
      required: true,
      index: true,
    },

    purpose: {
      type: String,
      enum: ['REGISTRATION', 'FARMER_LOGIN', 'DEALER_LOGIN', 'LOGIN', 'PASSWORD_RESET'],
      required: true,
      index: true,
    },

    otpHash: {
      type: String,
      required: true,
    },

    attempts: {
      type: Number,
      default: 0,
    },

    maxAttempts: {
      type: Number,
      default: 5,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    resendAvailableAt: {
      type: Date,
      required: true,
    },

    consumedAt: {
      type: Date,
      default: null,
    },

    registrationPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    resetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    resetCompletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// TTL index — automatically removes expired OTP challenges
otpChallengeSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// Used for finding OTP challenges by mobile and purpose
otpChallengeSchema.index({
  mobile: 1,
  purpose: 1,
  createdAt: -1,
});

module.exports = mongoose.model('OtpChallenge', otpChallengeSchema);