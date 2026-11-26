import mongoose from 'mongoose';

const facilitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Facility name is required'],
      trim: true,
      index: true,
    },
    code: {
      type: String,
      required: [true, 'Unique facility code is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      enum: [
        'phc',
        'chc',
        'area_hospital',
        'district_hospital',
        'tertiary_cancer_center',
        'medical_college',
      ],
      required: [true, 'Facility level/type is required'],
      index: true,
    },
    district: {
      type: String,
      required: true,
      default: 'Alluri Sitharama Raju',
      index: true,
    },
    mandal: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    address: {
      street: String,
      city: String,
      pinCode: String,
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    specialties: [
      {
        type: String,
        trim: true,
        index: true,
      },
    ],
    hasBiopsyFacility: {
      type: Boolean,
      default: true,
    },
    hasTelemedicineSuite: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'facilities',
  }
);

facilitySchema.index({ name: 'text', mandal: 'text', district: 'text' });

export const Facility = mongoose.model('Facility', facilitySchema);
export const Hospital = Facility; // Alias for Hospital
export default Facility;
