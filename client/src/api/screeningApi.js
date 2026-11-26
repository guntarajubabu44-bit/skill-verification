import axiosClient from './axiosClient.js';

export const screeningApi = {
  /**
   * Create a new screening entry
   * @param {Object} data - { patientId, symptomsSnapshot, exposureSnapshot, priorityHint, clientRef, notes }
   */
  createScreening: async (data) => {
    const res = await axiosClient.post('/screenings', data);
    return res.data;
  },

  /**
   * Get screening details by ID
   * @param {string} id - Screening ID
   */
  getScreeningById: async (id) => {
    const res = await axiosClient.get(`/screenings/${id}`);
    return res.data;
  },

  /**
   * Upload an intraoral clinical photo with progress feedback
   * @param {string} screeningId
   * @param {Object} uploadParams - { file, siteTag, annotationJson }
   * @param {Function} [onProgress] - Callback (percent: number) => void
   */
  uploadClinicalImage: async (screeningId, { file, siteTag, annotationJson }, onProgress) => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('siteTag', siteTag);
    if (annotationJson) {
      formData.append(
        'annotationJson',
        typeof annotationJson === 'string' ? annotationJson : JSON.stringify(annotationJson)
      );
    }

    const res = await axiosClient.post(`/screenings/${screeningId}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
    });

    return res.data;
  },

  /**
   * Get short-lived signed URL for an image
   * @param {string} imageId
   */
  getSignedUrl: async (imageId) => {
    const res = await axiosClient.get(`/images/${imageId}/signed-url`);
    return res.data;
  },

  /**
   * Submit a batch of offline synchronized items
   * @param {Array} items - Array of syncItemSchema
   */
  syncBatch: async (items) => {
    const res = await axiosClient.post('/sync/batch', { items });
    return res.data;
  },

  /**
   * Get VHW task list and follow-up items
   */
  getVhwTasks: async () => {
    const res = await axiosClient.get('/vhw/tasks');
    return res.data;
  },

  /**
   * Get referrals associated with VHW's cluster
   */
  getReferrals: async (params = {}) => {
    const res = await axiosClient.get('/referrals', { params });
    return res.data;
  },
};

export default screeningApi;
