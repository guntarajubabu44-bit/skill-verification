import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import * as adminController from '../controllers/adminController.js';

const router = Router();

// Enforce authentication & admin authorization on all admin routes
router.use(requireAuth);
router.use(requireRole('admin'));

// Admin Dashboard stats & metrics
router.get('/stats', adminController.getAdminStatsHandler);

// Management endpoints
router.get('/patients', adminController.getAdminPatientsHandler);
router.get('/doctors', adminController.getAdminDoctorsHandler);
router.get('/staff', adminController.getAdminStaffHandler);
router.get('/facilities', adminController.getAdminFacilitiesHandler);
router.get('/audit-logs', adminController.getAdminAuditLogsHandler);

export default router;
