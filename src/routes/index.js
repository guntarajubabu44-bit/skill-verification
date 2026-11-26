import { Router } from 'express';
import publicRoutes from './publicRoutes.js';
import authRoutes from './authRoutes.js';
import patientRoutes from './patientRoutes.js';
import screeningRoutes from './screeningRoutes.js';
import aiRoutes from './aiRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import telemedicineRoutes from './telemedicineRoutes.js';
import referralRoutes from './referralRoutes.js';
import investigationRoutes from './investigationRoutes.js';
import auditRoutes from './auditRoutes.js';
import navigatorRoutes from './navigatorRoutes.js';
import districtRoutes from './districtRoutes.js';
import adminRoutes from './adminRoutes.js';
import notificationRoutes from './notificationRoutes.js';

const router = Router();

// Mount public routes
router.use('/', publicRoutes);

// Mount authentication and authorization routes
router.use('/auth', authRoutes);
router.use('/notifications', notificationRoutes);

// Mount patient registry and consent routes
router.use('/patients', patientRoutes);

// Mount screening, images, offline sync, and VHW task routes
router.use('/', screeningRoutes);

// Mount AI inference and provenance routes
router.use('/', aiRoutes);

// Mount clinical review and MO workflow routes
router.use('/', reviewRoutes);

// Mount specialist portal and telemedicine routes (both root and /telemedicine prefix)
router.use('/', telemedicineRoutes);
router.use('/telemedicine', telemedicineRoutes);

// Mount referral and appointment lifecycle routes
router.use('/', referralRoutes);

// Mount investigation, diagnostics, clinical conclusions and treatment routes
router.use('/', investigationRoutes);

// Mount admin audit log search and cryptographic chain verification
router.use('/audit', auditRoutes);

// Mount patient navigator worklists, contact attempts, transport, and reminder routes
router.use('/navigator', navigatorRoutes);

// Mount district dashboard aggregates and export routes
router.use('/district', districtRoutes);

// Mount admin management, statistics and platform monitoring routes
router.use('/admin', adminRoutes);

export default router;
