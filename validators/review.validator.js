import { z } from 'zod';

const rubricScore = z
  .object({
    criterion: z.string().trim().min(1).max(120),
    score: z.number().min(0),
    maxScore: z.number().positive(),
    comments: z.string().max(2000).optional(),
  })
  .strict();
const evidence = z
  .object({
    type: z.string().max(40).optional(),
    url: z.string().url(),
    name: z.string().trim().min(1).max(160),
    notes: z.string().max(1000).optional(),
  })
  .strict();
export const completeReviewSchema = {
  body: z
    .object({
      decision: z.enum(['approved', 'rejected', 'revision_requested']),
      score: z.number().int().min(0).max(100),
      feedback: z.string().trim().min(1).max(5000),
      rubricScores: z.array(rubricScore).max(30).optional(),
      evidence: z.array(evidence).max(20).optional(),
    })
    .strict(),
};
export const declineReviewSchema = {
  body: z.object({ reason: z.string().trim().min(5).max(1000) }).strict(),
};
