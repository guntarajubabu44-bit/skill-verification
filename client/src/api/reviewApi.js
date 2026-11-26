import axiosClient from './axiosClient.js';

export const reviewApi = {
  /**
   * Get MO Review Queue with filters, sorting, and pagination
   * @param {Object} [params] - { status, priority, village, phcId, page, limit, sort }
   */
  getReviewQueue: async (params = {}) => {
    const res = await axiosClient.get('/reviews/queue', { params });
    return res.data;
  },

  /**
   * Submit signed clinical review for a screening
   * @param {string} screeningId
   * @param {Object} reviewData - { action, clinicalFindings, decision, notes, aiStance }
   */
  submitReview: async (screeningId, reviewData) => {
    const res = await axiosClient.post(`/screenings/${screeningId}/review`, reviewData);
    return res.data;
  },

  /**
   * Amend an existing signed review note
   * @param {string} reviewId
   * @param {Object} amendmentData - { clinicalFindings, decision, notes, action }
   */
  amendReview: async (reviewId, amendmentData) => {
    const res = await axiosClient.post(`/reviews/${reviewId}/amend`, amendmentData);
    return res.data;
  },

  /**
   * Request image recapture from VHW
   * @param {string} screeningId
   * @param {Object} recaptureData - { siteTags, reason, instructionsForVhw }
   */
  requestRecapture: async (screeningId, recaptureData) => {
    const res = await axiosClient.post(`/screenings/${screeningId}/request-recapture`, recaptureData);
    return res.data;
  },

  /**
   * Create referral directly from review
   * @param {string} screeningId
   * @param {Object} referralData - { toFacilityName, specialty, priority, reasonText }
   */
  createReferral: async (screeningId, referralData) => {
    const res = await axiosClient.post(`/screenings/${screeningId}/create-referral`, referralData);
    return res.data;
  },

  /**
   * Get all historical clinical reviews for a screening
   * @param {string} screeningId
   */
  getReviewsForScreening: async (screeningId) => {
    const res = await axiosClient.get(`/screenings/${screeningId}/reviews`);
    return res.data;
  },
};

export default reviewApi;
