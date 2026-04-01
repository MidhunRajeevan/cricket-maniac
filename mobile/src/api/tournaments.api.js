import api from './api';

export const getAllTournaments = (params) => api.get('/tournaments', { params });
export const getTournamentById = (id) => api.get(`/tournaments/${id}`);
export const getTournamentSummary = (id) => api.get(`/tournaments/${id}/summary`);
