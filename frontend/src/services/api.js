import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('krikbuzz_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      'Request failed';
    err.friendlyMessage = message;
    return Promise.reject(err);
  }
);

export const authApi = {
  signup: (payload) => api.post('/api/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  me: () => api.get('/api/users/me').then((r) => r.data),
  myAchievements: () => api.get('/api/users/me/achievements').then((r) => r.data),
  myPredictions: () => api.get('/api/users/me/predictions').then((r) => r.data),
  myLeaderboardPosition: (matchId = 'demo') =>
    api.get('/api/users/me/leaderboard-position', { params: { matchId } }).then((r) => r.data),
};

export const matchApi = {
  list: (status) => api.get('/api/matches', { params: status ? { status } : {} }).then((r) => r.data),
  get: (key) => api.get(`/api/matches/${key}`).then((r) => r.data),
  scorecard: (key) => api.get(`/api/matches/${key}/scorecard`).then((r) => r.data),
  balls: (key, since) =>
    api.get(`/api/matches/${key}/balls`, { params: since != null ? { since } : {} }).then((r) => r.data),
  commentary: (key) => api.get(`/api/matches/${key}/commentary`).then((r) => r.data),
  summaries: (key) => api.get(`/api/matches/${key}/summaries`).then((r) => r.data),
  teams: () => api.get('/api/teams').then((r) => r.data),
  createMatch: (payload) => api.post('/api/matches', payload).then((r) => r.data),
  updateStatus: (id, status) => api.patch(`/api/matches/${id}/status`, { status }).then((r) => r.data),
};

export const predictionApi = {
  submit: (key, payload) => api.post(`/api/matches/${key}/predictions`, payload).then((r) => r.data),
  state: (key) => api.get(`/api/matches/${key}/predictions/state`).then((r) => r.data),
  mine: (key) => api.get(`/api/matches/${key}/predictions/me`).then((r) => r.data),
  leaderboard: (key) => api.get(`/api/matches/${key}/leaderboard`).then((r) => r.data),
};

export const chatApi = {
  list: (key) => api.get(`/api/matches/${key}/chat`).then((r) => r.data),
  send: (key, text) => api.post(`/api/matches/${key}/chat`, { text }).then((r) => r.data),
};

export const aiApi = {
  ask: (key, question) => api.post(`/api/matches/${key}/ask`, { question }).then((r) => r.data),
  historyMatches: () => api.get('/api/history/matches').then((r) => r.data),
  matchReview: (key) => api.get(`/api/history/matches/${key}/review`).then((r) => r.data),
  headToHead: (team1, team2) =>
    api.get('/api/history/head-to-head', { params: { team1, team2 } }).then((r) => r.data),
  createConversation: (payload) => api.post('/api/ai-review/conversations', payload).then((r) => r.data),
  listConversations: () => api.get('/api/ai-review/conversations').then((r) => r.data),
  getConversationMessages: (id) =>
    api.get(`/api/ai-review/conversations/${id}/messages`).then((r) => r.data),
  sendReviewMessage: (id, content) =>
    api.post(`/api/ai-review/conversations/${id}/messages`, { content }).then((r) => r.data),
  submitViewpoint: (payload) => api.post('/api/ai-review/viewpoints', payload).then((r) => r.data),
  myViewpoints: () => api.get('/api/ai-review/viewpoints/me').then((r) => r.data),
  matchConsensus: (key) => api.get(`/api/ai-review/viewpoints/match/${key}`).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get('/api/admin/dashboard').then((r) => r.data),
  users: () => api.get('/api/admin/users').then((r) => r.data),
  moderation: () => api.get('/api/admin/moderation').then((r) => r.data),
  startSim: (key = 'demo') => api.post(`/api/matches/${key}/simulate`).then((r) => r.data),
  stopSim: (key = 'demo') => api.post(`/api/matches/${key}/simulate/stop`).then((r) => r.data),
};

export const healthApi = {
  check: () => api.get('/api/health').then((r) => r.data),
};
