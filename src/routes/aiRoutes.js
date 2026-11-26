import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();

// 1. Model Provenance & Regulatory Card (Public / Transparent)
router.get('/ai/provenance', aiController.getAIProvenanceHandler);

// 2. Trigger AI Inference Analysis
router.post(
  '/screenings/:id/analyze',
  requireAuth,
  requireRole('vhw', 'mo', 'admin', 'patient'),
  aiController.triggerAnalysisHandler
);

// 3. Get Append-Only Historical AI Results
router.get(
  '/screenings/:id/ai-results',
  requireAuth,
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'district_admin', 'admin', 'patient'),
  aiController.getAIResultsHandler
);

export default router;
