import api from './api';

export const getActiveAuction = () => api.get('/bidding/auction/active');
export const createAuction = (data) => api.post('/bidding/auction/create', data);
export const startAuction = (id) => api.post(`/bidding/auction/${id}/start`);
export const placeBid = (id, data) => api.post(`/bidding/auction/${id}/bid`, data);
export const sellPlayer = (id, data) => api.post(`/bidding/auction/${id}/sell`, data);
export const markUnsold = (id, data) => api.post(`/bidding/auction/${id}/unsold`, data);
export const getAuctionResults = (id) => api.get(`/bidding/auction/${id}/history`);
export const getAuctionById = (id) => api.get(`/bidding/auction/${id}/status`);

// Fee config & enrollment
export const getAuctionFees = (id) => api.get(`/bidding/auction/${id}/fees`);
export const enrollInAuction = (id) => api.post(`/bidding/auction/${id}/enrollment/member`);
export const confirmEnrollmentPayment = (id, data) => api.post(`/bidding/auction/${id}/enrollment/confirm`, data);
export const getEnrollments = (id) => api.get(`/bidding/auction/${id}/enrollments`);

// Guest player registration
export const registerGuestPlayer = (data) => api.post('/bidding/guest-players/register', data);
