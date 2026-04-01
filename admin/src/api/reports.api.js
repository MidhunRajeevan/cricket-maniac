import api from './api';

export const getDashboard = () =>
  api.get('/reports/dashboard');

export const getMembersReport = () =>
  api.get('/reports/members');

export const getFinancialReport = (params) =>
  api.get('/reports/financial', { params });

export const getMatchesReport = () =>
  api.get('/reports/matches');

export const getCharityReport = () =>
  api.get('/reports/charity');

export const getBidding = () =>
  api.get('/bidding/auction/active');

export const getAuctionById = (id) =>
  api.get(`/bidding/auction/${id}/status`);

export const createAuction = (data) =>
  api.post('/bidding/auction/create', data);

export const startAuction = (id) =>
  api.post(`/bidding/auction/${id}/start`);

export const sellPlayer = (id, data) =>
  api.post(`/bidding/auction/${id}/sell`, data);

export const markUnsold = (id, data) =>
  api.post(`/bidding/auction/${id}/unsold`, data);

export const getAuctionResults = (id) =>
  api.get(`/bidding/auction/${id}/history`);

// Auction fee config & enrollment
export const getAuctionFees = (id) =>
  api.get(`/bidding/auction/${id}/fees`);

export const configureAuctionFees = (id, data) =>
  api.post(`/bidding/auction/${id}/fees/configure`, data);

export const setMemberDiscount = (id, data) =>
  api.post(`/bidding/auction/${id}/fees/discount`, data);

export const removeMemberDiscount = (id, memberId) =>
  api.delete(`/bidding/auction/${id}/fees/discount/${memberId}`);

export const openEnrollment = (id, data) =>
  api.post(`/bidding/auction/${id}/enrollment/open`, data);

export const closeEnrollment = (id) =>
  api.post(`/bidding/auction/${id}/enrollment/close`);

export const getEnrollments = (id) =>
  api.get(`/bidding/auction/${id}/enrollments`);

// Guest players
export const getGuestPlayers = (params) =>
  api.get('/bidding/guest-players', { params });

export const approveGuestPlayer = (id) =>
  api.post(`/bidding/guest-players/${id}/approve`);

export const rejectGuestPlayer = (id) =>
  api.post(`/bidding/guest-players/${id}/reject`);
