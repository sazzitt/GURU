import { apiRequest } from './api.js';

export const dashboardApi = {
  getSummary: () => apiRequest('/dashboard/summary'),
};
