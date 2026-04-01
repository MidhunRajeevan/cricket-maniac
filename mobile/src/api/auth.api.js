import api from './api';

export const sendOTP = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOTP = (phone, otp) => api.post('/auth/verify-otp', { phone, otp });
export const register = (data) => api.post('/auth/register', data);
export const login = (phone, password) => api.post('/auth/login', { phone, password });
export const logout = (refreshToken) => api.post('/auth/logout', { refreshToken });
