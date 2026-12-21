import { apiRequest } from './api.js';

export const calendarApi = {
  getFeed: (start, end) =>
    apiRequest(
      `/calendar/feed?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
    ),
  createEvent: (payload) => apiRequest('/calendar/events', { method: 'POST', body: payload }),
  updateEvent: (id, payload) =>
    apiRequest(`/calendar/events/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteEvent: (id) =>
    apiRequest(`/calendar/events/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const remindersApi = {
  list: (status) =>
    apiRequest(`/reminders${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  create: (payload) => apiRequest('/reminders', { method: 'POST', body: payload }),
  update: (id, payload) =>
    apiRequest(`/reminders/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  markNotified: (id) =>
    apiRequest(`/reminders/${encodeURIComponent(id)}/notified`, { method: 'POST' }),
  remove: (id) => apiRequest(`/reminders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const analyticsApi = {
  getReport: (start, end) =>
    apiRequest(
      `/analytics/report?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`
    ),
};
