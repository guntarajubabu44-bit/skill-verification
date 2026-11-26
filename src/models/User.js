import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_ROLES = [
  'patient',
  'vhw',
  'staff',
  'mo',
  'doctor',
  'specialist',
  'hospital_manager',
  'diagnostic_staff',
  'district_admin',
  'navigator',
  'admin',
];

export const PRIVILEGED_ROLES = ['mo', 'doctor', 'specialist', 'hospital_manager', 'district_admin', 'admin'];

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false, // never return in queries by default
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'patient',
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'pending_mfa', 'suspended'],
      default: 'active',
    },
    preferredLanguage: {
      type: String,
      enum: ['te', 'en'],
      default: 'te',
    },
    mfa: {
      enabled: {
        type: Boolean,
        default: false,
      },
      secretEnc: {
        type: String,
        select: false, // encrypted at rest
      },
      verifiedAt: Date,
    },
    phcId: {
      type: String,
      trim: true,
    },
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
    },
    specialty: {
      type: String,
      trim: true,
    },
    failedLogins: {
      type: Number,
      default: 0,
    },
    lockedUntil: {
      type: Date,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ phcId: 1 });

// Helper to check lockout
userSchema.methods.isLocked = function () {
  return !!(this.lockedUntil && this.lockedUntil > Date.now());
};

// Increment failed login count and lock if >= 5 attempts
userSchema.methods.incrementFailedLogins = async function () {
  this.failedLogins = (this.failedLogins || 0) + 1;
  if (this.failedLogins >= 5) {
    this.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lock
  }
  return this.save();
};

// Reset failed login counter on successful authentication
userSchema.methods.resetLockout = async function () {
  this.failedLogins = 0;
  this.lockedUntil = undefined;
  this.lastLoginAt = new Date();
  return this.save();
};

// Password comparison method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

export const User = mongoose.model('User', userSchema);
