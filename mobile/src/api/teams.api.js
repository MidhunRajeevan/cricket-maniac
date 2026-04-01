import api from './api';

export const getAllTeams = () => api.get('/teams');
export const getTeamById = (id) => api.get(`/teams/${id}`);
export const getSquad = (id, season) => api.get(`/teams/${id}/squad`, { params: { season } });
