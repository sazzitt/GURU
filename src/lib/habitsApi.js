import { apiRequest } from './api.js';

export const habitsApi = {
  list({ date, includeArchived = false, category } = {}) {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (includeArchived) params.set('includeArchived', 'true');
    if (category) params.set('category', category);
    const qs = params.toString();
    return apiRequest(`/habits${qs ? `?${qs}` : ''}`);
  },

  create(payload) {
    return apiRequest('/habits', { method: 'POST', body: payload });
  },

  update(id, payload) {
    return apiRequest(`/habits/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload });
  },

  archive(id) {
    return apiRequest(`/habits/${encodeURIComponent(id)}/archive`, { method: 'POST' });
  },

  restore(id) {
    return apiRequest(`/habits/${encodeURIComponent(id)}/restore`, { method: 'POST' });
  },

  remove(id) {
    return apiRequest(`/habits/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  toggleLog(id, { date, completed, note }) {
    return apiRequest(`/habits/${encodeURIComponent(id)}/log`, {
      method: 'PUT',
      body: {
        date,
        completed,
        ...(note !== undefined ? { note } : {}),
      },
    });
  },
};

export const checkInsApi = {
  getDay(date) {
    return apiRequest(`/check-ins/${encodeURIComponent(date)}`);
  },

  saveDay(date, payload) {
    return apiRequest(`/check-ins/${encodeURIComponent(date)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  closeDay(date) {
    return apiRequest(`/check-ins/${encodeURIComponent(date)}/close`, {
      method: 'POST',
    });
  },

  reopenDay(date) {
    return apiRequest(`/check-ins/${encodeURIComponent(date)}/reopen`, {
      method: 'POST',
    });
  },
};

export const checkinSimpleApi = {
  getState: () => apiRequest('/checkin/state'),
  saveSetup: (payload) => apiRequest('/checkin/setup', { method: 'POST', body: payload }),
  saveToday: (payload) => apiRequest('/checkin/today', { method: 'POST', body: payload }),
};

export const historyApi = {
  getCalendar(month) {
    return apiRequest(`/history/calendar?month=${encodeURIComponent(month)}`);
  },

  getDay(date) {
    return apiRequest(`/history/day/${encodeURIComponent(date)}`);
  },
};
