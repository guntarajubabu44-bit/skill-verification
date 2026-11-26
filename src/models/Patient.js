import mongoose from 'mongoose';

export const EXPOSURE_TYPES = [
  'smoking',
  'chewing_tobacco',
  'gutkha',
  'areca_nut',
  'reverse_smoking',
  'alcohol',
  'other',
];

export const SYMPTOM_TYPES = [
  'ulcers',
  'white_patch',
  'red_patch',
  'pain',
  'swallowing_difficulty',
  'restricted_mouth_opening',
  'bleeding',
  'visible_growth',
  'other',
];

const exposureItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: EXPOSURE_TYPES,
      required: true,
    },
    durationYears: {
      type: Number,
      min: 0,
      default: 0,
    },
    frequencyPerDay: {
      type: Number,
      min: 0,
      default: 0,
    },
    current: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const symptomItemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: SYMPTOM_TYPES,
      required: true,
    },
    site: {
      type: String,
      trim: true,
    },
    durationDays: {
      type: Number,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const patientSchema = new mongoose.Schema(
  {
    patientCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    nameNormalized: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    dob: {
      type: Date,
    },
    approxAgeYears: {
      type: Number,
      min: 0,
      max: 125,
      required: true,
    },
    sex: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true,
    },
    contact: {
      phoneEnc: {
        type: String, // Encrypted phone number via AES-256-GCM
      },
      phoneLast4: {
        type: String,
        trim: true,
      },
      phoneHash: {
        type: String, // SHA-256 hash for exact duplicate lookup without decrypting
        index: true,
      },
    },
    address: {
      village: {
        type: String,
        required: true,
        trim: true,
        index: true,
      },
      habitation: {
        type: String,
        trim: true,
      },
      gramPanchayat: {
        type: String,
        trim: true,
      },
      mandal: {
        type: String,
        required: true,
        trim: true,
      },
      phc: {
        type: String,
        required: true,
        trim: true,
        index: true,
      },
    },
    exposures: {
      type: [exposureItemSchema],
      default: [],
    },
    symptoms: {
      type: [symptomItemSchema],
      default: [],
    },
    previousHistory: {
      pastScreeningCount: { type: Number, default: 0 },
      pastReferralsCount: { type: Number, default: 0 },
      notes: { type: String, trim: true },
    },
    abhaId: {
      type: String,
      trim: true,
    },
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pathwayStatus: {
      type: String,
      enum: ['screening_active', 'evaluation_in_progress', 'treatment_active', 'closed_out'],
      default: 'screening_active',
      index: true,
    },
    closeout: {
      isClosed: {
        type: Boolean,
        default: false,
        index: true,
      },
      closedAt: Date,
      closedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      reason: {
        type: String,
        enum: [
          'pathway_completed_disease_free',
          'pathway_completed_treatment_finished',
          'patient_deceased',
          'relocated_outside_district',
          'repeatedly_refused_treatment',
          'opted_out_formal_withdrawal',
        ],
      },
      notes: {
        type: String,
        trim: true,
      },
    },
    isSynthetic: {
      type: Boolean,
      default: true,
    },
    uploadedReports: [
      {
        reportType: { type: String, default: 'biopsy_report' },
        title: { type: String, required: true },
        fileUrl: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
        notes: { type: String, trim: true },
        sharedWithDoctor: { type: Boolean, default: true },
      },
    ],
    version: {
      type: Number,
      default: 1,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'patients',
  }
);

patientSchema.index({ 'address.phc': 1, nameNormalized: 1 });
patientSchema.index({ 'address.village': 1, approxAgeYears: 1 });
patientSchema.index({ 'contact.phoneHash': 1, 'address.village': 1 });

export const Patient = mongoose.model('Patient', patientSchema);
