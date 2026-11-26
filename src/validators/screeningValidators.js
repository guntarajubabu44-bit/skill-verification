import { z } from 'zod';
import { imageQualityConfig } from '../config/imageQuality.js';

export const createScreeningSchema = z.object({
  patientId: z.string().min(1, 'patientId is required'),
  symptomsSnapshot: z.array(z.any()).optional(),
  exposureSnapshot: z.array(z.any()).optional(),
  priorityHint: z.enum(['routine', 'soon', 'urgent']).optional().default('routine'),
  clientRef: z.string().optional(),
  notes: z.string().optional(),
});

export const syncItemSchema = z.object({
  idempotencyKey: z.string().min(1, 'idempotencyKey is required for offline sync'),
  clientId: z.string().min(1, 'clientId is required'),
  action: z.enum(['create_screening', 'update_screening']),
  clientVersion: z.number().optional().default(1),
  recordId: z.string().optional(),
  payload: z.record(z.any()).optional().default({}),
});

export const syncBatchSchema = z.object({
  items: z.array(syncItemSchema).min(1, 'Sync batch must contain at least one item'),
});

export const uploadImageBodySchema = z.object({
  siteTag: z.enum(imageQualityConfig.SITE_TAGS),
  annotationJson: z.string().optional(), // JSON string from multipart form
});
