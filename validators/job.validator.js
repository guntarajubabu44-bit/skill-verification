import { z } from 'zod';

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid ID');
const skills = z.array(z.object({ skill: id, minLevel: z.enum(['proficient', 'advanced', 'expert']).optional(), weight: z.number().min(0).max(100).optional(), mandatory: z.boolean().optional() }).strict()).min(1).max(50);
const bodySchema = z.object({
  title: z.string().trim().min(2).max(160), company: z.string().trim().min(1).max(160), description: z.string().trim().min(1).max(12000),
  requiredSkills: skills, location: z.string().trim().max(160).optional(), remote: z.boolean().optional(),
  type: z.enum(['full-time', 'part-time', 'contract', 'internship', 'temporary']).optional(),
  salaryRange: z.object({ min: z.number().min(0).nullable().optional(), max: z.number().min(0).nullable().optional(), currency: z.string().length(3).optional() }).strict().optional(),
  status: z.enum(['draft', 'open', 'closed']).optional(),
}).strict();
export const createJobSchema = { body: bodySchema };
export const updateJobSchema = { body: bodySchema.partial() };
export const shortlistSchema = { body: z.object({ matchId: id }).strict() };
