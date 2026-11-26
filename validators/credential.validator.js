import { z } from 'zod';

export const issueCredentialValidator = z.object({
  reviewId: z.string().min(1, 'Review ID is required'),
});

export const revokeCredentialValidator = z.object({
  reason: z
    .string()
    .min(10, 'Revocation reason must be at least 10 characters long')
    .max(500, 'Revocation reason cannot exceed 500 characters'),
});

export default {
  issueCredentialValidator,
  revokeCredentialValidator,
};
