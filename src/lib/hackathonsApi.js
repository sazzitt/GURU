import { apiRequest } from './api.js';

export const hackathonsApi = {
  list(status) {
    return apiRequest(`/hackathons${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  },
  create(payload) {
    return apiRequest('/hackathons', { method: 'POST', body: payload });
  },
  update(id, payload) {
    return apiRequest(`/hackathons/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload });
  },
  remove(id) {
    return apiRequest(`/hackathons/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
