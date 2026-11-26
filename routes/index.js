import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import skillRoutes from './skill.routes.js';
import challengeRoutes from './challenge.routes.js';
import submissionRoutes from './submission.routes.js';
import credentialRoutes from './credential.routes.js';
import paymentRoutes from './payment.routes.js';
import credentialController from '../controllers/credential.controller.js';
import portfolioRoutes from './portfolio.routes.js';
import leaderboardRoutes from './leaderboard.routes.js';
import badgeRoutes from './badge.routes.js';
import employerRoutes from './employer.routes.js';
import integrationRoutes from './integration.routes.js';
import jobRoutes from './job.routes.js';
import disputeRoutes from './dispute.routes.js';
import adminRoutes from './admin.routes.js';
import reviewRoutes from './review.routes.js';
import verifierRoutes from './verifier.routes.js';
import notificationRoutes from './notification.routes.js';
import chatRoutes from './chat.routes.js';
import callRoutes from './call.routes.js';
import { publicVerifyLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// Foundational health route
router.use('/', healthRoutes);

// Authentication routes (/api/v1/auth/*)
router.use('/auth', authRoutes);

// User profile routes (/api/v1/users/*)
router.use('/users', userRoutes);

// Skills taxonomy routes (/api/v1/skills/*)
router.use('/skills', skillRoutes);

// Challenge catalog routes (/api/v1/challenges/*)
router.use('/challenges', challengeRoutes);

// Submission engine routes (/api/v1/submissions/*)
router.use('/submissions', submissionRoutes);

// Evidence-based credential routes (/api/v1/credentials/*)
router.use('/credentials', credentialRoutes);

// Transparent review payment & escrow ledger routes (/api/v1/payments/*)
router.use('/payments', paymentRoutes);
router.use('/notifications', notificationRoutes);
router.use('/chats', chatRoutes);
router.use('/calls', callRoutes);
router.use('/portfolio', portfolioRoutes);
router.use('/leaderboard', leaderboardRoutes);
router.use('/badges', badgeRoutes);
router.use('/employer', employerRoutes);
router.use('/integrations', integrationRoutes);
router.use('/jobs', jobRoutes);
router.use('/disputes', disputeRoutes);
router.use('/admin', adminRoutes);
router.use('/reviews', reviewRoutes);
router.use('/verifiers', verifierRoutes);

// Public verification route (/api/v1/verify/:credentialId)
router.get('/verify/:credentialId', publicVerifyLimiter, credentialController.verify);

export default router;
