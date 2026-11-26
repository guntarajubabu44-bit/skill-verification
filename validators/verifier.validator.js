import { z } from 'zod';

const profileFields = {
  company: z.string().trim().min(2).max(160),
  jobTitle: z.string().trim().min(2).max(160),
  yearsExperience: z.coerce.number().min(0).max(60),
  expertise: z.preprocess(
    (value) => {
      if (typeof value !== 'string') return value;
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    },
    z
      .array(z.string().regex(/^[0-9a-f]{24}$/i))
      .min(1)
      .max(50)
  ),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  bio: z.string().trim().min(20).max(3000),
};
export const applyVerifierSchema = { body: z.object(profileFields) };
export const updateVerifierSchema = {
  body: z
    .object({
      bio: profileFields.bio.optional(),
      expertise: profileFields.expertise.optional(),
      isAvailable: z.boolean().optional(),
      maxActiveReviews: z.number().int().min(1).max(50).optional(),
    })
    .strict(),
};
