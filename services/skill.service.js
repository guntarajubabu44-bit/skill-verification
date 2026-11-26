import slugify from 'slugify';
import { Skill } from '../models/skill.model.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';

/**
 * Generate a unique slug for a skill
 * @param {string} name
 * @returns {Promise<string>}
 */
const generateUniqueSkillSlug = async (name) => {
  const baseSlug = slugify(name, { lower: true, strict: true });
  let candidateSlug = baseSlug;
  let counter = 1;

  while (await Skill.findOne({ slug: candidateSlug })) {
    candidateSlug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return candidateSlug;
};

/**
 * Create a new skill
 */
export const createSkill = async ({ name, category, isActive = true }) => {
  const slug = await generateUniqueSkillSlug(name);

  const skill = await Skill.create({
    name: name.trim(),
    slug,
    category: category.trim(),
    isActive,
  });

  return skill;
};

/**
 * List skills with optional filtering and pagination
 */
export const listSkills = async (query = {}) => {
  const { limit, skip, sort, getMeta } = paginate(query, {
    defaultSort: 'name',
  });

  const filter = {};
  if (query.category) {
    filter.category = query.category;
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  } else {
    filter.isActive = true; // default to active skills
  }
  if (query.search) {
    filter.name = { $regex: query.search, $options: 'i' };
  }

  const [skills, totalDocs] = await Promise.all([
    Skill.find(filter).sort(sort).skip(skip).limit(limit),
    Skill.countDocuments(filter),
  ]);

  return {
    skills,
    meta: getMeta(totalDocs),
  };
};

/**
 * Get skill by ID or slug
 */
export const getSkillByIdOrSlug = async (idOrSlug) => {
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(idOrSlug);
  const filter = isObjectId ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] } : { slug: idOrSlug };

  const skill = await Skill.findOne(filter);
  if (!skill) {
    throw new AppError(`Skill '${idOrSlug}' not found.`, 404);
  }

  return skill;
};

export default {
  createSkill,
  listSkills,
  getSkillByIdOrSlug,
};
