import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const profile = {
  get: () => api.get('/profile').then(r => r.data),
  update: (data) => api.put('/profile', data).then(r => r.data),
};

export const runs = {
  getLog: (date, week) => api.get('/runs/log', { params: { date, week } }).then(r => r.data),
  addLog: (entry) => api.post('/runs/log', entry).then(r => r.data),
  deleteLog: (id) => api.delete(`/runs/log/${id}`).then(r => r.data),
  getStats: (period = 'all') => api.get('/runs/stats', { params: { period } }).then(r => r.data),
  getRecent: () => api.get('/runs/recent').then(r => r.data),
  getById: (id) => api.get(`/runs/${id}`).then(r => r.data),
};

export const plan = {
  generate: () => api.post('/plan/generate').then(r => r.data),
  getCurrentWeek: () => api.get('/plan/sessions', { params: { week: 'current' } }).then(r => r.data),
  getAll: () => api.get('/plan/sessions').then(r => r.data),
  clear: () => api.delete('/plan').then(r => r.data),
  getSuggestion: () => api.get('/plan/suggest').then(r => r.data),
  getAnalytics: () => api.get('/plan/analytics').then(r => r.data),
};

export const news = {
  getAll: () => api.get('/news').then(r => r.data),
};

export const parkruns = {
  getNearby: (lat, lng, limit = 10) =>
    api.get('/parkruns', { params: { lat, lng, limit } }).then(r => r.data),
};

export const points = {
  getSummary: () => api.get('/points/summary').then(r => r.data),
  getHistory: () => api.get('/points/history').then(r => r.data),
};

export const achievements = {
  getAll: () => api.get('/achievements').then(r => r.data),
  check: () => api.post('/achievements/check').then(r => r.data),
};

export const races = {
  getUpcoming: () => api.get('/races').then(r => r.data),
  getAll: () => api.get('/races/all').then(r => r.data),
  add: (data) => api.post('/races', data).then(r => r.data),
  bulkAdd: (races) => api.post('/races/bulk', { races }).then(r => r.data),
  update: (id, data) => api.put(`/races/${id}`, data).then(r => r.data),
  remove: (id) => api.delete(`/races/${id}`).then(r => r.data),
  importFromTRT: () => api.get('/races/import/total-race').then(r => r.data),
};

export const pbs = {
  get: () => api.get('/runs/pbs').then(r => r.data),
};

export const fitness = {
  get: () => api.get('/runs/fitness').then(r => r.data),
};

export const heatmap = {
  get: () => api.get('/runs/heatmap').then(r => r.data),
};

export const shoes = {
  list: () => api.get('/shoes').then(r => r.data),
  create: (data) => api.post('/shoes', data).then(r => r.data),
  update: (id, data) => api.put(`/shoes/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/shoes/${id}`).then(r => r.data),
  assignToRun: (runId, shoeId) => api.put(`/runs/${runId}/shoe`, { shoe_id: shoeId }).then(r => r.data),
};

export const routeMap = {
  get: (stravaId) => api.get(`/strava/activity/${stravaId}/route`).then(r => r.data),
};

export const strava = {
  getStatus: () => api.get('/strava/status').then(r => r.data),
  getAuthUrl: (client_id, client_secret) =>
    api.get('/strava/auth-url', { params: { client_id, client_secret } }).then(r => r.data),
  sync: () => api.post('/strava/sync').then(r => r.data),
  disconnect: () => api.delete('/strava/disconnect').then(r => r.data),
  getSplits: (activityId) => api.get(`/strava/activity/${activityId}/splits`).then(r => r.data),
};

export default api;
