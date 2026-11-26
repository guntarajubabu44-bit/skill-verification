import axiosClient from './axiosClient.js';

export const aiApi = {
  /**
   * Retrieve AI model provenance, model card, safety filters, and regulatory limits
   */
  getProvenance: async () => {
    const res = await axiosClient.get('/ai/provenance');
    return res.data;
  },

  /**
   * Trigger AI inference analysis for a screening record
   * @param {string} screeningId
   * @param {Object} [params] - { provider: 'demo'|'gemini', options }
   */
  analyzeScreening: async (screeningId, params = {}) => {
    const res = await axiosClient.post(`/screenings/${screeningId}/analyze`, params);
    return res.data;
  },

  /**
   * Retrieve historical append-only AI inference results for a screening
   * @param {string} screeningId
   */
  getScreeningAIResults: async (screeningId) => {
    const res = await axiosClient.get(`/screenings/${screeningId}/ai-results`);
    return res.data;
  },
};

export default aiApi;
