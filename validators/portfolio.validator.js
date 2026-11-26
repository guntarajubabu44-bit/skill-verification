import { z } from 'zod';

const optionalUrl = z.string().trim().refine((value) => value === '' || z.string().url().safeParse(value).success, 'Must be a valid URL or empty').optional();
export const updatePortfolioSchema = { body: z.object({
  username: z.string().trim().min(2).max(40).regex(/^[a-zA-Z0-9]+(?:[-_ ][a-zA-Z0-9]+)*$/).optional(),
  headline: z.string().trim().max(160).optional(), bio: z.string().trim().max(3000).optional(), location: z.string().trim().max(120).optional(),
  links: z.object({ github: optionalUrl, linkedin: optionalUrl, website: optionalUrl }).strict().partial().optional(),
  privacy: z.object({
    isPublic: z.boolean().optional(), showEmail: z.boolean().optional(), showEvidence: z.boolean().optional(), showScores: z.boolean().optional(),
    hiddenCredentialIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(100).optional(),
  }).strict().partial().optional(),
  openToWork: z.boolean().optional(), featuredCredentials: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(50).optional(),
}).strict() };

export const projectSchema = { body: z.object({
  title: z.string().trim().min(1).max(120), description: z.string().trim().max(2000).optional(),
  repoUrl: optionalUrl, liveUrl: optionalUrl, tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  submission: z.string().regex(/^[a-f\d]{24}$/i).optional(), credential: z.string().regex(/^[a-f\d]{24}$/i).optional(),
}).strict() };
