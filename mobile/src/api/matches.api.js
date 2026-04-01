import api from './api';

export const getAllMatches = (params) => api.get('/matches', { params });
export const getUpcomingMatches = (limit) => api.get('/matches/upcoming', { params: { limit } });
export const getRecentMatches = (limit) => api.get('/matches/recent', { params: { limit } });
export const getMatchById = (id) => api.get(`/matches/${id}`);
export const markAvailability = (matchId, is_available, reason) =>
  api.post(`/matches/${matchId}/availability`, { is_available, reason });
