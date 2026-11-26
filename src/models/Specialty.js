import mongoose from 'mongoose';

const specialtySchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    nameEn: {
      type: String,
      required: true,
      trim: true,
    },
    nameTe: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'specialties',
  }
);

export const Specialty = mongoose.model('Specialty', specialtySchema);
export default Specialty;
