import axios from 'axios';

// Use same-origin "/api" in production; keep localhost URL in local development
const API_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:3000/api');

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token from localStorage to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('gymdesk_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Extract friendly error message cleanly and handle expired sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthEndpoint = error.config?.url?.includes('/auth/login');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('gymdesk_token');
      localStorage.removeItem('gymdesk_user');
      window.dispatchEvent(new Event('gymdesk:unauthorized'));
    }

    const message =
      error.response?.data?.message || error.message || 'Something went wrong. Please try again.';

    return Promise.reject(new Error(message));
  }
);

export default api;
