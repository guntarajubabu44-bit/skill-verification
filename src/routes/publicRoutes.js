import { Router } from 'express';
import { getStatsHandler } from '../controllers/statsController.js';
import { getHealthHandler } from '../controllers/healthController.js';

const router = Router();

// Health check
router.get('/health', getHealthHandler);

// Public platform real statistics
router.get('/public/stats', getStatsHandler);

export default router;
