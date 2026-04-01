import api from './api';

export const getAllMatches = (params) =>
  api.get('/matches', { params });

export const getMatchById = (id) =>
  api.get(`/matches/${id}`);

export const createMatch = (data) =>
  api.post('/matches', data);

export const startMatch = (id, data) =>
  api.post(`/matches/${id}/start`, data);

export const updateScore = (id, data) =>
  api.put(`/matches/${id}/score`, data);

export const recordResult = (id, data) =>
  api.post(`/matches/${id}/result`, data);
