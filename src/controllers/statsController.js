import { getPublicStats } from '../services/statsService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getStatsHandler = async (req, res, next) => {
  try {
    const stats = await getPublicStats();
    return sendSuccess(res, stats);
  } catch (error) {
    next(error);
  }
};
