import { z } from 'zod';

export const createSubmissionSchema = {
  body: z.object({
    repoUrl: z.string().trim().url('Repository URL must be a valid URL').optional().or(z.literal('')),
    liveUrl: z.string().trim().url('Live URL must be a valid URL').optional().or(z.literal('')),
    writeup: z.string().trim().optional().default(''),
  }),
};

export const updateSubmissionSchema = {
  body: z.object({
    repoUrl: z.string().trim().url('Repository URL must be a valid URL').optional().or(z.literal('')),
    liveUrl: z.string().trim().url('Live URL must be a valid URL').optional().or(z.literal('')),
    writeup: z.string().trim().optional(),
    submit: z.boolean().optional(),
    note: z.string().trim().optional(),
  }),
};

export default {
  createSubmissionSchema,
  updateSubmissionSchema,
};
