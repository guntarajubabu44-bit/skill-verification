import axiosClient from './axiosClient.js';

export const getNotifications = async () => {
  const response = await axiosClient.get('/notifications');
  return response.data || [];
};

export const markNotificationRead = async (id) => {
  const response = await axiosClient.patch(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await axiosClient.patch('/notifications/read-all');
  return response.data;
};