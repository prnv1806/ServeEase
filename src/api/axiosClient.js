import axios from 'axios';
import { toast } from 'sonner';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

let onUnauthorizedCallback = null;
let last401ToastAt = 0;

export function setUnauthorizedHandler(cb) {
  onUnauthorizedCallback = cb;
}

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('serveease_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('serveease_token');
      localStorage.removeItem('serveease_user');
      const now = Date.now();
      if (now - last401ToastAt > 3000) {
        last401ToastAt = now;
        toast.error('Session expired. Please sign in again.');
      }
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.error?.message || err?.message || fallback;
}

export function getApiErrorCode(err) {
  return err?.response?.data?.error?.code || null;
}

export default axiosClient;
