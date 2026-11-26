import slugify from 'slugify';
import { Challenge } from '../models/challenge.model.js';
import { Skill } from '../models/skill.model.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';

/**
 * Generate a unique slug for a challenge
 * @param {string} title
 * @returns {Promise<string>}
 */
const generateUniqueChallengeSlug = async (title) => {
  const baseSlug = slugify(title, { lower: true, strict: true });
  let candidateSlug = baseSlug;
  let counter = 1;

  while (await Challenge.findOne({ slug: candidateSlug })) {
    candidateSlug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidateSlug;
};

/**
 * Validate rubric weights total exactly 100
 * @param {Array<{ weight: number }>} rubric
 */
export const validateRubricWeights = (rubric) => {
  if (!Array.isArray(rubric) || rubric.length === 0) {
    throw new AppError('Challenge must have at least one rubric item.', 400);
  }

  const totalWeight = rubric.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
  if (Math.abs(totalWeight - 100) > 0.01) {
    throw new AppError(
      `Rubric item weights must total exactly 100. Current total: ${totalWeight}`,
      400
    );
  }
};

/**
 * Create a new challenge
 */
export const createChallenge = async ({
  user,
  title,
  description,
  skill: skillId,
  difficulty,
  rubric,
  deliverables = [],
  estimatedHours = 2,
  reviewFee = 0,
  passingScore = 70,
  status = 'draft',
}) => {
  // Validate rubric weights
  validateRubricWeights(rubric);

  // Validate skill exists
  const skill = await Skill.findById(skillId);
  if (!skill) {
    throw new AppError(`Skill with ID '${skillId}' not found.`, 404);
  }

  const slug = await generateUniqueChallengeSlug(title);

  const challenge = await Challenge.create({
    title: title.trim(),
    slug,
    description: description.trim(),
    skill: skill._id,
    difficulty,
    rubric,
    deliverables,
    estimatedHours,
    reviewFee,
    passingScore,
    status,
    createdBy: user._id,
  });

  return challenge.populate([
    { path: 'skill', select: 'name slug category' },
    { path: 'createdBy', select: 'name email role' },
  ]);
};

/**
 * List challenges with filtering, search, and visibility permissions
 */
export const listChallenges = async (query = {}, currentUser = null) => {
  const { limit, skip, sort, getMeta } = paginate(query, {
    defaultSort: '-createdAt',
  });

  const filter = {};

  // Visibility logic:
  // - Admins can query any status
  // - Creators can see their own challenges in any status
  // - Public/learners can ONLY see 'published'
  const isAdmin = currentUser?.role === 'admin';
  const isVerifier = currentUser?.role === 'verifier';

  if (isAdmin) {
    if (query.status) {
      filter.status = query.status;
    }
  } else if (isVerifier && currentUser?._id) {
    if (query.status) {
      filter.$or = [{ status: 'published' }, { createdBy: currentUser._id, status: query.status }];
    } else {
      filter.$or = [{ status: 'published' }, { createdBy: currentUser._id }];
    }
  } else {
    // Non-admin / public / learner: only published
    filter.status = 'published';
  }

  // Filter by difficulty
  if (query.difficulty) {
    filter.difficulty = query.difficulty;
  }

  // Filter by skill
  if (query.skill) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(query.skill);
    if (isObjectId) {
      filter.skill = query.skill;
    } else {
      const skillDoc = await Skill.findOne({ slug: query.skill });
      if (skillDoc) {
        filter.skill = skillDoc._id;
      }
    }
  }

  // Search by text index or title regex
  if (query.search) {
    filter.$text = { $search: query.search };
  }

  const [challenges, totalDocs] = await Promise.all([
    Challenge.find(filter)
      .populate('skill', 'name slug category')
      .populate('createdBy', 'name role')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Challenge.countDocuments(filter),
  ]);

  return {
    challenges,
    meta: getMeta(totalDocs),
  };
};

/**
 * Get challenge by ID or slug with visibility enforcement
 */
export const getChallengeByIdOrSlug = async (idOrSlug, currentUser = null) => {
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
  const filter = isObjectId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug };

  const challenge = await Challenge.findOne(filter)
    .populate('skill', 'name slug category')
    .populate('createdBy', 'name email role');

  if (!challenge) {
    throw new AppError(`Challenge '${idOrSlug}' not found.`, 404);
  }

  // Visibility check: non-published challenges visible only to creator or admin
  const isOwner = currentUser?._id && challenge.createdBy._id.equals(currentUser._id);
  const isAdmin = currentUser?.role === 'admin';

  if (challenge.status !== 'published' && !isOwner && !isAdmin) {
    throw new AppError(`Challenge '${idOrSlug}' not found.`, 404);
  }

  return challenge;
};

/**
 * Update challenge by ID (creator or admin only)
 */
export const updateChallenge = async (id, updateData, currentUser) => {
  const challenge = await Challenge.findById(id);

  if (!challenge) {
    throw new AppError(`Challenge with ID '${id}' not found.`, 404);
  }

  const isOwner = currentUser?._id && challenge.createdBy.equals(currentUser._id);
  const isAdmin = currentUser?.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to edit this challenge.', 403);
  }

  // If rubric is being updated, validate weights total 100
  if (updateData.rubric) {
    validateRubricWeights(updateData.rubric);
    challenge.rubric = updateData.rubric;
  }

  // If title is updated, optionally refresh slug
  if (updateData.title && updateData.title.trim() !== challenge.title) {
    challenge.title = updateData.title.trim();
    challenge.slug = await generateUniqueChallengeSlug(challenge.title);
  }

  // If skill is updated, verify it exists
  if (updateData.skill) {
    const skill = await Skill.findById(updateData.skill);
    if (!skill) {
      throw new AppError(`Skill with ID '${updateData.skill}' not found.`, 404);
    }
    challenge.skill = skill._id;
  }

  // Apply other updatable fields
  const updatableFields = [
    'description',
    'difficulty',
    'deliverables',
    'estimatedHours',
    'reviewFee',
    'passingScore',
    'status',
  ];

  for (const field of updatableFields) {
    if (updateData[field] !== undefined) {
      challenge[field] = updateData[field];
    }
  }

  await challenge.save();

  return challenge.populate([
    { path: 'skill', select: 'name slug category' },
    { path: 'createdBy', select: 'name email role' },
  ]);
};

export default {
  createChallenge,
  listChallenges,
  getChallengeByIdOrSlug,
  updateChallenge,
};
