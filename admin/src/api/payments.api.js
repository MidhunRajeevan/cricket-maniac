import api from './api';

export const getAllDues = (params) =>
  api.get('/payments/dues/all', { params });

export const createBulkDues = (data) =>
  api.post('/payments/dues/create-bulk', data);

export const waiveDue = (dueId, reason) =>
  api.post(`/payments/dues/${dueId}/waive`, { reason });

export const getPaymentReport = () =>
  api.get('/payments/report');
