import { z } from 'zod';

const rubricItemSchema = z.object({
  criterion: z.string().trim().min(2, 'Criterion must be at least 2 characters long'),
  description: z.string().trim().optional().default(''),
  weight: z.number().min(1, 'Weight must be at least 1').max(100, 'Weight cannot exceed 100'),
  maxScore: z.number().min(1, 'Max score must be at least 1'),
});

export const createChallengeSchema = {
  body: z.object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters long')
      .max(200, 'Title cannot exceed 200 characters'),
    description: z.string().trim().min(10, 'Description must be at least 10 characters long'),
    skill: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Skill must be a valid ObjectId'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
    rubric: z
      .array(rubricItemSchema)
      .min(1, 'At least one rubric item is required')
      .refine(
        (items) => {
          const total = items.reduce((acc, curr) => acc + curr.weight, 0);
          return Math.abs(total - 100) < 0.01;
        },
        { message: 'Rubric weights must total exactly 100.' }
      ),
    deliverables: z.array(z.string().trim()).optional().default([]),
    estimatedHours: z.number().positive().optional().default(2),
    reviewFee: z.number().min(0, 'Review fee cannot be negative').optional().default(0),
    passingScore: z.number().min(1).max(100).optional().default(70),
    status: z.enum(['draft', 'published', 'archived', 'flagged']).optional().default('draft'),
  }),
};

export const updateChallengeSchema = {
  body: z.object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().min(10).optional(),
    skill: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Skill must be a valid ObjectId').optional(),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
    rubric: z
      .array(rubricItemSchema)
      .min(1)
      .refine(
        (items) => {
          const total = items.reduce((acc, curr) => acc + curr.weight, 0);
          return Math.abs(total - 100) < 0.01;
        },
        { message: 'Rubric weights must total exactly 100.' }
      )
      .optional(),
    deliverables: z.array(z.string().trim()).optional(),
    estimatedHours: z.number().positive().optional(),
    reviewFee: z.number().min(0).optional(),
    passingScore: z.number().min(1).max(100).optional(),
    status: z.enum(['draft', 'published', 'archived', 'flagged']).optional(),
  }),
};

export default {
  createChallengeSchema,
  updateChallengeSchema,
};
