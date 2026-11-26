import { Consent } from '../models/Consent.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Middleware that blocks screening creation or imaging without active consent
 */
export const requireActiveConsent = (purpose = 'examination') => {
  return async (req, res, next) => {
    try {
      const patientId = req.params.patientId || req.body.patientId || req.params.id;

      if (!patientId) {
        throw ApiError.badRequest('PATIENT_ID_REQUIRED', 'Patient ID is required to verify consent.', 'సమ్మతిని ధృవీకరించడానికి రోగి ఐడి అవసరం.');
      }

      const hasConsent = await Consent.hasActiveConsent(patientId, purpose);

      if (!hasConsent) {
        throw ApiError.forbidden(
          'ACTIVE_CONSENT_REQUIRED',
          `Action blocked: No active '${purpose}' consent found for this patient. Consent must be granted before proceeding.`,
          `చర్య నిరోధించబడింది: ఈ రోగికి చెల్లుబాటు అయ్యే '${purpose}' సమ్మతి లేదు. కొనసాగడానికి ముందు సమ్మతి అవసరం.`
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
