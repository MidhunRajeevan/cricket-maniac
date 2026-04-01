import api from './api';

export const getAllEvents = (params) =>
  api.get('/events', { params });

export const getEventById = (id) =>
  api.get(`/events/${id}`);

export const createEvent = (data) =>
  api.post('/events', data);

export const updateEvent = (id, data) =>
  api.put(`/events/${id}`, data);

export const checkInMember = (eventId, memberId) =>
  api.post(`/events/${eventId}/checkin`, { member_id: memberId });

export const getAttendance = (eventId) =>
  api.get(`/events/${eventId}/attendance`);
