import api from './api';

export const getAllTeams = () =>
  api.get('/teams');

export const getTeamById = (id) =>
  api.get(`/teams/${id}`);

export const getTeamSquad = (id, season) =>
  api.get(`/teams/${id}/squad`, { params: { season } });

export const updateTeam = (id, data) =>
  api.put(`/teams/${id}`, data);

export const assignOwner = (id, memberId) =>
  api.post(`/teams/${id}/assign-owner`, { memberId });
