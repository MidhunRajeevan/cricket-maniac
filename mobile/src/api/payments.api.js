import api from './api';

export const getMemberDues = () => api.get('/payments/dues');
export const initiateDuePayment = (dueId) => api.post(`/payments/dues/${dueId}/pay`);
export const verifyPayment = (data) => api.post('/payments/verify', data);
export const getPaymentHistory = () => api.get('/payments/history');
