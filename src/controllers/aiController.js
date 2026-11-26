import * as aiService from '../services/ai/aiService.js';
import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Trigger AI inference analysis for a screening record
 * POST /api/v1/screenings/:id/analyze
 */
export const triggerAnalysisHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { provider, options } = req.body;

    const result = await aiService.runInference({
      screeningId: id,
      providerName: provider,
      options: options || {},
      user: req.user,
    });

    return sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Retrieve append-only historical AI results for a screening record
 * GET /api/v1/screenings/:id/ai-results
 */
export const getAIResultsHandler = async (req, res, next) => {
  try {
    const { id } = req.params;

    const results = await aiService.getAIResultsForScreening(id);

    return sendSuccess(res, results, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Retrieve AI model provenance, model card, and regulatory safety guardrails
 * GET /api/v1/ai/provenance
 */
export const getAIProvenanceHandler = async (req, res, next) => {
  try {
    const provenance = aiService.getAIProvenance();

    return sendSuccess(res, provenance, 200);
  } catch (error) {
    next(error);
  }
};
