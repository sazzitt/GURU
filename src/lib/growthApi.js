import { apiRequest, ApiError } from './api.js';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

export const physicalApi = {
  // Simple two-state setup & today checklist
  getState: () => apiRequest('/physical/state'),
  saveSetup: (payload) => apiRequest('/physical/setup', { method: 'POST', body: payload }),
  saveToday: (payload) => apiRequest('/physical/today', { method: 'POST', body: payload }),

  // Weekly planner
  getPlans: () => apiRequest('/physical/plans'),
  savePlan: (dayOfWeek, payload) =>
    apiRequest(`/physical/plans/${dayOfWeek}`, { method: 'PUT', body: payload }),

  // Workout sessions & sets/reps
  getSessions: () => apiRequest('/physical/sessions'),
  createSession: (payload) => apiRequest('/physical/sessions', { method: 'POST', body: payload }),
  updateSession: (id, payload) =>
    apiRequest(`/physical/sessions/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteSession: (id) =>
    apiRequest(`/physical/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Body weight & measurements
  getMeasurements: () => apiRequest('/physical/measurements'),
  saveMeasurement: (payload) => apiRequest('/physical/measurements', { method: 'PUT', body: payload }),
  deleteMeasurement: (id) =>
    apiRequest(`/physical/measurements/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Nutrition, protein & water
  getNutrition: (date) =>
    apiRequest(`/physical/nutrition${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  saveNutrition: (date, payload) =>
    apiRequest(`/physical/nutrition/${encodeURIComponent(date)}`, { method: 'PUT', body: payload }),

  // Skincare & grooming
  getGrooming: (date) =>
    apiRequest(`/physical/grooming${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  createGroomingItem: (payload) =>
    apiRequest('/physical/grooming/items', { method: 'POST', body: payload }),
  updateGroomingItem: (id, payload) =>
    apiRequest(`/physical/grooming/items/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteGroomingItem: (id) =>
    apiRequest(`/physical/grooming/items/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  toggleGroomingLog: (id, payload) =>
    apiRequest(`/physical/grooming/items/${encodeURIComponent(id)}/log`, { method: 'PUT', body: payload }),

  // Private progress photos
  getPhotos: (month) =>
    apiRequest(`/physical/photos${month ? `?month=${encodeURIComponent(month)}` : ''}`),
  async uploadPhoto(formData) {
    let response;
    try {
      response = await fetch(`${API_BASE}/physical/photos`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
    } catch {
      throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach API server.');
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const err = data?.error || {};
      throw new ApiError(response.status, err.code || 'UPLOAD_FAILED', err.message || 'Upload failed');
    }
    return data;
  },
  updatePhoto: (id, payload) =>
    apiRequest(`/physical/photos/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deletePhoto: (id) =>
    apiRequest(`/physical/photos/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Monthly comparison
  getComparison: (monthA, monthB) =>
    apiRequest(
      `/physical/comparison?monthA=${encodeURIComponent(monthA)}&monthB=${encodeURIComponent(monthB)}`
    ),
};

export const mentalApi = {
  // Simple two-state setup & today checklist
  getState: () => apiRequest('/mental/state'),
  saveSetup: (payload) => apiRequest('/mental/setup', { method: 'POST', body: payload }),
  saveToday: (payload) => apiRequest('/mental/today', { method: 'POST', body: payload }),

  // Mood
  getMoods: () => apiRequest('/mental/moods'),
  saveMood: (date, payload) =>
    apiRequest(`/mental/moods/${encodeURIComponent(date)}`, { method: 'PUT', body: payload }),
  deleteMood: (id) => apiRequest(`/mental/moods/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Meditation
  getMeditations: () => apiRequest('/mental/meditations'),
  createMeditation: (payload) => apiRequest('/mental/meditations', { method: 'POST', body: payload }),
  updateMeditation: (id, payload) =>
    apiRequest(`/mental/meditations/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteMeditation: (id) =>
    apiRequest(`/mental/meditations/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Reading
  getBooks: () => apiRequest('/mental/books'),
  createBook: (payload) => apiRequest('/mental/books', { method: 'POST', body: payload }),
  updateBook: (id, payload) =>
    apiRequest(`/mental/books/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteBook: (id) => apiRequest(`/mental/books/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // English-speaking practice
  getSpeaking: () => apiRequest('/mental/speaking'),
  createSpeaking: (payload) => apiRequest('/mental/speaking', { method: 'POST', body: payload }),
  updateSpeaking: (id, payload) =>
    apiRequest(`/mental/speaking/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteSpeaking: (id) =>
    apiRequest(`/mental/speaking/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Private journal
  getJournal: () => apiRequest('/mental/journal'),
  createJournal: (payload) => apiRequest('/mental/journal', { method: 'POST', body: payload }),
  updateJournal: (id, payload) =>
    apiRequest(`/mental/journal/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteJournal: (id) =>
    apiRequest(`/mental/journal/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Screen-time habits
  getScreenTime: () => apiRequest('/mental/screen-time'),
  saveScreenTime: (date, payload) =>
    apiRequest(`/mental/screen-time/${encodeURIComponent(date)}`, { method: 'PUT', body: payload }),
  deleteScreenTime: (id) =>
    apiRequest(`/mental/screen-time/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Weekly reflections
  getReflections: () => apiRequest('/mental/reflections'),
  saveReflection: (weekKey, payload) =>
    apiRequest(`/mental/reflections/${encodeURIComponent(weekKey)}`, { method: 'PUT', body: payload }),
  deleteReflection: (id) =>
    apiRequest(`/mental/reflections/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
