import mongoose from 'mongoose';

const userBadgeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  badge: { type: mongoose.Schema.Types.ObjectId, ref: 'BadgeDefinition', required: true },
  awardedAt: { type: Date, default: Date.now },
  meta: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true });
userBadgeSchema.index({ user: 1, badge: 1 }, { unique: true });

export const UserBadge = mongoose.model('UserBadge', userBadgeSchema);
export default UserBadge;
