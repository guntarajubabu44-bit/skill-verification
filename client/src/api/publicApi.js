import axiosClient from './axiosClient.js';

export const publicApi = {
  getPublicStats: async () => {
    const res = await axiosClient.get('/public/stats');
    return res.data;
  },

  getHealth: async () => {
    const res = await axiosClient.get('/health');
    return res.data;
  },
};
