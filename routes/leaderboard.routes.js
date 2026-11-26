import { Router } from 'express';
import leaderboardController from '../controllers/leaderboard.controller.js';

const router = Router();
router.get('/', leaderboardController.global);
router.get('/:skillId', leaderboardController.skill);
export default router;
