import api from './api';

export const getAllCauses = (params) => api.get('/charity', { params });
export const getCauseById = (id) => api.get(`/charity/${id}`);
export const getCauseSummary = (id) => api.get(`/charity/${id}/summary`);
export const contribute = (id, amount, note, is_anonymous) =>
  api.post(`/charity/${id}/contribute`, { amount, note, is_anonymous });
export const confirmContribution = (id, data) => api.post(`/charity/${id}/confirm`, data);
export const getMemberHistory = () => api.get('/charity/member/history');
