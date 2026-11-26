import mongoose from 'mongoose';

const badgeDefinitionSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  iconUrl: { type: String, default: '' },
  criteria: { type: mongoose.Schema.Types.Mixed, required: true },
  tier: { type: String, enum: ['bronze', 'silver', 'gold', 'platinum'], default: 'bronze' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const BadgeDefinition = mongoose.model('BadgeDefinition', badgeDefinitionSchema);
export default BadgeDefinition;
