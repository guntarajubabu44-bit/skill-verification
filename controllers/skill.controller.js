import skillService from '../services/skill.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { logAudit } from '../utils/audit.js';

/**
 * List skills (taxonomy)
 * GET /api/v1/skills
 */
export const getSkills = catchAsync(async (req, res) => {
  const { skills, meta } = await skillService.listSkills(req.query);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Skills retrieved successfully',
    data: { skills },
    meta,
  });
});

/**
 * Create a new skill (admin or verifier)
 * POST /api/v1/skills
 */
export const createSkill = catchAsync(async (req, res) => {
  const { name, category, isActive } = req.body;

  const skill = await skillService.createSkill({
    name,
    category,
    isActive,
  });

  await logAudit(req, 'SKILL_CREATE', 'Skill', skill._id, {
    name: skill.name,
    category: skill.category,
  });

  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Skill created successfully',
    data: { skill },
  });
});

export default {
  getSkills,
  createSkill,
};
