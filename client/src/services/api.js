import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    // Trigger session expiry handler on 401 except for login/register/me bootstrap calls
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/me');

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
};

export const readingsApi = {
  list: (params = {}) => api.get('/readings', { params }).then((r) => r.data),
  getOne: (id) => api.get(`/readings/${id}`).then((r) => r.data),
  create: (payload) => api.post('/readings', payload).then((r) => r.data),
  update: (id, payload) => api.put(`/readings/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/readings/${id}`).then((r) => r.data),
};

export const reportsApi = {
  daily: (date) => api.get('/reports/daily', { params: { date } }).then((r) => r.data),
  monthToDate: (date) => api.get('/reports/month-to-date', { params: { date } }).then((r) => r.data),
  monthly: (date) => api.get('/reports/monthly', { params: { date } }).then((r) => r.data),
};

export default api;
