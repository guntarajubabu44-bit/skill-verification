import mongoose from 'mongoose';

const treatmentLinkageSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    conclusionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClinicalConclusion',
      required: false,
      index: true,
    },
    facility: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: true,
      index: true,
    },
    treatmentType: {
      type: String,
      enum: [
        'surgery',
        'radiation',
        'chemotherapy',
        'palliative',
        'multimodal',
        'observation_and_followup',
      ],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'planned',
        'initiated',
        'in_progress',
        'completed',
        'defaulted',
        'referred_higher_center',
      ],
      default: 'planned',
      index: true,
    },
    initiationDate: {
      type: Date,
      required: true,
      index: true,
    },
    completionDate: {
      type: Date,
      required: false,
    },
    treatingOncologist: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    regimenDetails: {
      type: String,
      trim: true,
    },
    financialScheme: {
      type: String,
      enum: ['aarogyasri', 'pmjay', 'out_of_pocket', 'other'],
      default: 'aarogyasri',
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
    collection: 'treatment_linkages',
  }
);

treatmentLinkageSchema.index({ patientId: 1, status: 1 });
treatmentLinkageSchema.index({ facility: 1, initiationDate: -1 });

export const TreatmentLinkage = mongoose.model('TreatmentLinkage', treatmentLinkageSchema);
