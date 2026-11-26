import { z } from 'zod';

export const createApiKeySchema = { body: z.object({
  name: z.string().trim().min(1).max(100), scopes: z.array(z.enum(['search', 'verify'])).min(1).max(2).optional(),
  rateLimitPerMin: z.number().int().min(1).max(600).optional(), expiresAt: z.string().datetime().optional(),
}).strict() };
const search = z.object({
  skills: z.union([z.string(), z.array(z.string())]).optional(), level: z.enum(['proficient', 'advanced', 'expert']).optional(),
  minScore: z.coerce.number().min(0).max(100).default(0), location: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().positive().default(1), limit: z.coerce.number().int().positive().max(100).default(20),
});
export const searchCandidatesSchema = { query: search };
