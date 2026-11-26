import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import * as districtController from '../controllers/districtController.js';

const router = Router();

// All district dashboard routes require authentication and district_admin or admin role
router.use(requireAuth);
router.use(requireRole('district_admin', 'admin'));

// Aggregate statistics with small-cell suppression
router.get('/aggregates', districtController.getDistrictDashboardHandler);

// CSV export of aggregates only (zero individual records, zero patient PII)
router.get('/export', districtController.exportDistrictCsvHandler);

export default router;
