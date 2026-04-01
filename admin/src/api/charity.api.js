import api from './api';

export const getAllCauses = (params) =>
  api.get('/charity', { params });

export const getCauseById = (id) =>
  api.get(`/charity/${id}`);

export const getCauseSummary = (id) =>
  api.get(`/charity/${id}/summary`);

export const createCause = (data) =>
  api.post('/charity', data);

export const updateCause = (id, data) =>
  api.put(`/charity/${id}`, data);

export const completeCause = (id) =>
  api.post(`/charity/${id}/complete`);

export const getCharityStats = () =>
  api.get('/charity/stats');
