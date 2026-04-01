import api from './api';

export const getProfile = () => api.get('/members/profile');
export const updateProfile = (data) => api.put('/members/profile', data);
export const uploadPhoto = (formData) => api.post('/members/profile/photo', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const getMemberStats = (memberId) => api.get(`/matches/member/${memberId}/stats`);
