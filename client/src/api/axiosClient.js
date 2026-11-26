import axios from 'axios';

export const axiosClient = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  withCredentials: true, // for httpOnly refresh cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach bearer token
axiosClient.interceptors.request.use(
  (config) => {
    try {
      if (typeof window !== 'undefined') {
        const token =
          window.localStorage.getItem('aarogya_token') ||
          window.sessionStorage.getItem('aarogya_token');
        if (token && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (e) {
      // Storage unavailable fallback
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for consistent error extraction
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const errorEnvelope = error.response?.data?.error || {
      code: 'NETWORK_ERROR',
      messageEn: 'Unable to connect to the server. Please check your network connection.',
      messageTe: 'సర్వర్‌కు కనెక్ట్ చేయడం సాధ్యపడలేదు. దయచేసి నెట్‌వర్క్ తనిఖీ చేయండి.',
    };
    return Promise.reject(errorEnvelope);
  }
);

export default axiosClient;
