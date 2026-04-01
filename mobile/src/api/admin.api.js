import api from './api';

// Dashboard
export const getAdminDashboard = () => api.get('/reports/dashboard');
export const getRecentActivity = () => api.get('/reports/financial?limit=5');

// Member management
export const getPendingMembers = () => api.get('/members?status=pending&limit=50');
export const getAllMembers = (params = {}) => api.get('/members', { params });
export const getMemberById = (id) => api.get(`/members/${id}`);
export const approveMember = (id) => api.post(`/members/${id}/approve`);
export const rejectMember = (id) => api.post(`/members/${id}/reject`);
export const suspendMember = (id) => api.post(`/members/${id}/suspend`);

// Match management
export const createMatch = (data) => api.post('/matches', data);
export const getAllMatchesAdmin = (params = {}) => api.get('/matches', { params });
export const startMatch = (id, data) => api.post(`/matches/${id}/start`, data);
export const updateScore = (id, data) => api.put(`/matches/${id}/score`, data);
export const recordResult = (id, data) => api.post(`/matches/${id}/result`, data);
