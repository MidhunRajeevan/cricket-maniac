import axios from 'axios';
import { API_URL } from '../config';
import { getToken, clearAuth } from '../store/authStore';

const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await clearAuth();
      // Navigation reset is handled by AppNavigator watching auth state
    }
    return Promise.reject(error);
  }
);

export default api;
