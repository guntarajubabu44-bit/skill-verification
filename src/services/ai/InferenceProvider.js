/**
 * InferenceProvider Contract
 * Base interface for all oral screening AI inference adapters.
 */
export class InferenceProvider {
  /**
   * Analyze clinical screening oral images and patient context.
   * @param {Object} params
   * @param {Array<Object>} params.images - Decrypted image buffers with site tags
   * @param {Object} params.screening - Associated screening document snapshot
   * @param {Object} [params.options] - Optional runtime inference flags
   * @returns {Promise<{
   *   state: 'IMAGE_INSUFFICIENT' | 'SUSPICIOUS_FOR_CLINICAL_REVIEW' | 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
   *   structuredFindings: Object,
   *   confidence: number | null,
   *   localization: Object | null,
   *   modelName: string,
   *   modelVersion: string,
   *   latencyMs: number
   * }>}
   */
  async analyze(_params) {
    throw new Error('InferenceProvider.analyze() must be implemented by adapter subclass.');
  }

  /**
   * Return model provenance, training metadata, and regulatory card.
   * @returns {Object}
   */
  getProvenance() {
    throw new Error('InferenceProvider.getProvenance() must be implemented by adapter subclass.');
  }
}
