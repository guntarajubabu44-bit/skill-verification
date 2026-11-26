import { z } from 'zod';

const evidence = z.object({ type: z.string().trim().max(40).optional(), url: z.string().url(), name: z.string().trim().min(1).max(160), notes: z.string().trim().max(1000).optional() }).strict();
export const createDisputeSchema = { body: z.object({
  reviewId: z.string().regex(/^[a-f\d]{24}$/i), reason: z.string().trim().min(10).max(3000),
  category: z.enum(['unfair_rejection', 'verifier_misconduct', 'payment', 'technical', 'other']),
  evidence: z.array(evidence).max(20).optional(),
}).strict() };
