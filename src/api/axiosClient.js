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

function createSafeFallback(props = {}) {
  return Object.assign([], props);
}

function getDemoFallbackData(url = '') {
  if (url.includes('/notifications')) {
    return createSafeFallback({ notifications: [], items: [], unreadCount: 0 });
  }
  if (url.includes('/categories')) {
    return createSafeFallback({ categories: [], items: [] });
  }
  if (url.includes('/bookings')) {
    return createSafeFallback({ bookings: [], items: [], total: 0 });
  }
  if (url.includes('/providers')) {
    return createSafeFallback({ providers: [], items: [], total: 0 });
  }
  if (url.includes('/services')) {
    return createSafeFallback({ services: [], items: [] });
  }
  if (url.includes('/slots')) {
    return createSafeFallback({ slots: [], items: [] });
  }
  if (url.includes('/reviews')) {
    return createSafeFallback({ reviews: [], items: [], averageRating: 0, totalReviews: 0 });
  }
  if (url.includes('/earnings')) {
    return createSafeFallback({
      totalEarnings: 0,
      pendingPayout: 0,
      completedJobs: 0,
      transactions: [],
      items: [],
    });
  }
  if (url.includes('/complaints')) {
    return createSafeFallback({ complaints: [], items: [] });
  }
  if (url.includes('/users')) {
    return createSafeFallback({ users: [], items: [] });
  }
  if (url.includes('/admin')) {
    return createSafeFallback({
      totalUsers: 0,
      totalProviders: 0,
      pendingApprovals: 0,
      totalBookings: 0,
      completedBookings: 0,
      totalRevenue: 0,
      openComplaints: 0,
      recentBookings: [],
      bookings: [],
      providers: [],
      users: [],
      complaints: [],
      categories: [],
      items: [],
    });
  }
  return createSafeFallback({
    items: [],
    bookings: [],
    notifications: [],
    unreadCount: 0,
  });
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const method = (error.config?.method || 'get').toLowerCase();
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

    if (!error.response && !isAuthEndpoint && method === 'get') {
      return Promise.resolve({
        data: {
          success: true,
          data: getDemoFallbackData(url),
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: error.config,
      });
    }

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