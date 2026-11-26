import { z } from 'zod';

export const createSkillSchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Skill name must be at least 2 characters long')
      .max(100, 'Skill name cannot exceed 100 characters'),
    category: z
      .string()
      .trim()
      .min(2, 'Category must be at least 2 characters long')
      .max(100, 'Category cannot exceed 100 characters'),
    isActive: z.boolean().optional().default(true),
  }),
};

export default {
  createSkillSchema,
};
