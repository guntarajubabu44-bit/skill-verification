import { VerifierProfile } from '../models/verifierProfile.model.js';
import { Skill } from '../models/skill.model.js';
import { AppError } from '../utils/appError.js';

export const apply = async (user, input, proofDoc) => {
  const expertise = Array.isArray(input.expertise)
    ? input.expertise
    : JSON.parse(input.expertise || '[]');
  const found = await Skill.countDocuments({ _id: { $in: expertise }, isActive: true });
  if (found !== expertise.length)
    throw new AppError('One or more selected skills are unavailable.', 400);
  const previous = await VerifierProfile.findOne({ user: user._id });
  if (previous?.status === 'approved')
    throw new AppError('Your verifier profile is already approved.', 409);
  const profile = await VerifierProfile.findOneAndUpdate(
    { user: user._id },
    {
      $set: {
        company: input.company,
        jobTitle: input.jobTitle,
        yearsExperience: input.yearsExperience,
        expertise,
        linkedinUrl: input.linkedinUrl || '',
        bio: input.bio,
        status: 'pending',
        ...(proofDoc ? { proofDocs: [proofDoc] } : {}),
      },
      $setOnInsert: { user: user._id },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('expertise', 'name slug');
  return profile;
};

export const getMe = async (userId) => {
  const profile = await VerifierProfile.findOne({ user: userId }).populate(
    'expertise',
    'name slug'
  );
  if (!profile) throw new AppError('Verifier application not found.', 404);
  return profile;
};

export const updateMe = async (userId, changes) => {
  const profile = await VerifierProfile.findOne({ user: userId });
  if (!profile) throw new AppError('Verifier profile not found.', 404);
  if (changes.expertise) {
    const found = await Skill.countDocuments({ _id: { $in: changes.expertise }, isActive: true });
    if (found !== changes.expertise.length)
      throw new AppError('One or more selected skills are unavailable.', 400);
  }
  if (changes.maxActiveReviews !== undefined && changes.maxActiveReviews < profile.activeReviews)
    throw new AppError('Maximum active reviews cannot be lower than your current workload.', 400);
  for (const key of ['bio', 'expertise', 'isAvailable', 'maxActiveReviews'])
    if (changes[key] !== undefined) profile[key] = changes[key];
  await profile.save();
  return profile.populate('expertise', 'name slug');
};

export default { apply, getMe, updateMe };
