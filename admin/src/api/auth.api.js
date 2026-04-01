import api from './api';

export const login = (phone, password) =>
  api.post('/auth/login', { phone, password });

export const logout = (refreshToken) =>
  api.post('/auth/logout', { refreshToken });
