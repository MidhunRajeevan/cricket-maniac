import api from './api';

export const getUpcomingEvents = (limit) => api.get('/events/upcoming', { params: { limit } });
export const getAllEvents = (params) => api.get('/events', { params });
export const getEventById = (id) => api.get(`/events/${id}`);
export const rsvpEvent = (eventId, status) => api.post(`/events/${eventId}/rsvp`, { status });
