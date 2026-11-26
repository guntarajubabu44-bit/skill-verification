import axiosClient from './axiosClient.js';

export const adminApi = {
  getStats: async () => {
    const res = await axiosClient.get('/admin/stats');
    return res.data;
  },

  getPatients: async (params = {}) => {
    const res = await axiosClient.get('/admin/patients', { params });
    return res.data;
  },

  getDoctors: async (params = {}) => {
    const res = await axiosClient.get('/admin/doctors', { params });
    return res.data;
  },

  getStaff: async (params = {}) => {
    const res = await axiosClient.get('/admin/staff', { params });
    return res.data;
  },

  getFacilities: async (params = {}) => {
    const res = await axiosClient.get('/admin/facilities', { params });
    return res.data;
  },

  getAuditLogs: async (params = {}) => {
    const res = await axiosClient.get('/admin/audit-logs', { params });
    return res.data;
  },

  createStaffAccount: async (account) => {
    const res = await axiosClient.post('/auth/admin-create-staff', account);
    return res.data;
  },
};

export default adminApi;
