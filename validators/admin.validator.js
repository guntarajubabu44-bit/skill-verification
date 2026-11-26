import { z } from 'zod';

export const adminUserUpdateSchema = { body: z.object({
  name: z.string().trim().min(2).max(100).optional(), isActive: z.boolean().optional(), emailVerified: z.boolean().optional(),
  role: z.enum(['learner', 'verifier', 'employer', 'admin']).optional(),
}).strict().refine((data) => Object.keys(data).length > 0, 'At least one field is required') };
export const moderateChallengeSchema = { body: z.object({
  status: z.enum(['draft', 'published', 'archived', 'flagged']), note: z.string().trim().min(3).max(1000),
}).strict() };
export const resolveDisputeSchema = { body: z.object({
  action: z.enum(['uphold_review', 'reassign_verifier', 'override_approve', 'refund', 'dismiss']),
  note: z.string().trim().min(3).max(2000), verifierId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
}).strict().refine((data) => data.action !== 'reassign_verifier' || Boolean(data.verifierId), 'verifierId is required for reassign_verifier') };
