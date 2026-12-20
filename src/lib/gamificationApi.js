import { apiRequest } from './api.js';

export const gamificationApi = {
  getOverview() {
    return apiRequest('/gamification/overview');
  },

  getXpLedger(limit = 50) {
    return apiRequest(`/gamification/xp?limit=${encodeURIComponent(limit)}`);
  },

  evaluate() {
    return apiRequest('/gamification/evaluate', { method: 'POST' });
  },

  markNotificationsSeen() {
    return apiRequest('/gamification/notifications/mark-seen', { method: 'POST' });
  },
};
