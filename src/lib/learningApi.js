import { apiRequest } from './api.js';

export const collegeApi = {
  // Simple two-state setup & today checklist
  getState: () => apiRequest('/college/state'),
  saveSetup: (payload) => apiRequest('/college/setup', { method: 'POST', body: payload }),
  saveToday: (payload) => apiRequest('/college/today', { method: 'POST', body: payload }),

  getOverview: () => apiRequest('/college/overview'),

  createSemester: (payload) => apiRequest('/college/semesters', { method: 'POST', body: payload }),
  updateSemester: (id, payload) =>
    apiRequest(`/college/semesters/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteSemester: (id) =>
    apiRequest(`/college/semesters/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createSubject: (payload) => apiRequest('/college/subjects', { method: 'POST', body: payload }),
  deleteSubject: (id) =>
    apiRequest(`/college/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createChapter: (subjectId, payload) =>
    apiRequest(`/college/subjects/${encodeURIComponent(subjectId)}/chapters`, {
      method: 'POST',
      body: payload,
    }),
  createTopic: (chapterId, payload) =>
    apiRequest(`/college/chapters/${encodeURIComponent(chapterId)}/topics`, {
      method: 'POST',
      body: payload,
    }),
  updateTopic: (topicId, payload) =>
    apiRequest(`/college/topics/${encodeURIComponent(topicId)}`, { method: 'PATCH', body: payload }),
  deleteTopic: (topicId) =>
    apiRequest(`/college/topics/${encodeURIComponent(topicId)}`, { method: 'DELETE' }),

  createAttendance: (payload) => apiRequest('/college/attendance', { method: 'POST', body: payload }),
  deleteAttendance: (id) =>
    apiRequest(`/college/attendance/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createStudySession: (payload) =>
    apiRequest('/college/study-sessions', { method: 'POST', body: payload }),
  deleteStudySession: (id) =>
    apiRequest(`/college/study-sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createAssignment: (payload) => apiRequest('/college/assignments', { method: 'POST', body: payload }),
  updateAssignment: (id, payload) =>
    apiRequest(`/college/assignments/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
  deleteAssignment: (id) =>
    apiRequest(`/college/assignments/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createExam: (payload) => apiRequest('/college/exams', { method: 'POST', body: payload }),
  deleteExam: (id) => apiRequest(`/college/exams/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const aimlApi = {
  getChallenge: () => apiRequest('/aiml'),
  updateDay: (dayNumber, payload) =>
    apiRequest(`/aiml/days/${encodeURIComponent(dayNumber)}`, { method: 'PATCH', body: payload }),
  pause: (reason) => apiRequest('/aiml/pause', { method: 'POST', body: { reason } }),
  resume: () => apiRequest('/aiml/resume', { method: 'POST' }),
};
