import api from './api';

export const getAllMembers = (params) =>
  api.get('/members', { params });

export const getPendingMembers = () =>
  api.get('/members/pending');

export const getMemberById = (id) =>
  api.get(`/members/${id}`);

export const approveMember = (id) =>
  api.post(`/members/${id}/approve`);

export const rejectMember = (id) =>
  api.post(`/members/${id}/reject`);

export const suspendMember = (id) =>
  api.post(`/members/${id}/suspend`);

export const getMemberStats = (id) =>
  api.get(`/matches/member/${id}/stats`);
