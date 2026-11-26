import { Router } from 'express';
import * as auditController from '../controllers/auditController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';

const router = Router();

// All audit inspection routes are strictly role-restricted to administrators
router.use(requireAuth);
router.use(requireRole('admin', 'district_admin'));

// 1. Search and inspect tamper-evident audit logs
router.get('/logs', auditController.searchAuditLogsHandler);

// 2. Cryptographic hash-chain integrity verification
router.get('/verify-chain', auditController.verifyAuditChainHandler);

export default router;
