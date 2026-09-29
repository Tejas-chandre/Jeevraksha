const mongoose = require('mongoose');
const { ROLES } = require('../utils/roles');

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: [
        'Farmer', 'farmer',
        'Paraveterinary Worker', 'paraveterinary_worker', 'paraveterinary',
        'Veterinarian', 'veterinarian',
        'Laboratory Officer', 'laboratory_officer', 'laboratory',
        'Government Veterinary Authority', 'government_veterinary_authority', 'government', 'support_authority',
        'System Authority', 'system_authority', 'system', 'administrator',
        'Dealer', 'dealer'
      ],
      required: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
      index: true,
    },
    mobile: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      index: true,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    isMobileVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended', 'disabled'],
      default: 'active',
      index: true,
    },
    profile: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ mobile: 1, role: 1 });

module.exports = mongoose.model('User', userSchema);
