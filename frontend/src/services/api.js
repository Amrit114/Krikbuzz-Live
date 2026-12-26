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
    const status = err.response?.status;
    const serverMsg = err.response?.data?.message || err.response?.data?.error;
    let message = serverMsg;
    if (!message) {
      if (!err.response) message = 'Network error — check your connection or backend availability.';
      else if (status === 400) message = 'Invalid request. Please check your input.';
      else if (status === 401) message = 'Your session expired or you need to sign in.';
      else if (status === 403) message = 'You do not have permission to perform this action.';
      else if (status === 404) message = 'Requested resource was not found.';
      else if (status === 409) message = 'This action conflicts with the current match or room state.';
      else if (status === 422) message = 'Content was rejected by safety moderation.';
      else if (status === 429) message = 'Too many requests. Please slow down and try again.';
      else if (status >= 500) message = 'Server error occurred. Please try again shortly.';
      else message = err.message || 'Request failed';
    }
    err.friendlyMessage = message;
    return Promise.reject(err);
  }
);

export const authApi = {
  signup: (payload) => api.post('/api/auth/signup', payload).then((r) => r.data),
  login: (payload) => api.post('/api/auth/login', payload).then((r) => r.data),
  googleLogin: (idToken) => api.post('/api/auth/google', { idToken }).then((r) => r.data),
  changePassword: (payload) => api.post('/api/auth/change-password', payload).then((r) => r.data),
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
    api
      .get(`/api/matches/${key}/balls`, { params: since != null ? { since } : {} })
      .then((r) => (Array.isArray(r.data) ? r.data : r.data?.balls || [])),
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
  renameConversation: (id, title) =>
    api.patch(`/api/ai-review/conversations/${id}`, { title }).then((r) => r.data),
  deleteConversation: (id) =>
    api.delete(`/api/ai-review/conversations/${id}`),
  submitViewpoint: (payload) => api.post('/api/ai-review/viewpoints', payload).then((r) => r.data),
  myViewpoints: () => api.get('/api/ai-review/viewpoints/me').then((r) => r.data),
  matchConsensus: (key) => api.get(`/api/ai-review/viewpoints/match/${key}`).then((r) => r.data),
};

export const analyticsApi = {
  compareTeams: (team1, team2) =>
    api.get('/api/analytics/compare/teams', { params: { team1, team2 } }).then((r) => r.data),
  comparePlayers: (playerIds) =>
    api.get('/api/analytics/compare/players', { params: { playerIds: playerIds.join(',') } }).then((r) => r.data),
  players: (teamId) =>
    api.get('/api/players', { params: teamId ? { teamId } : {} }).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => api.get('/api/admin/dashboard').then((r) => r.data),
  auditLogs: () => api.get('/api/admin/audit-logs').then((r) => r.data),
  users: () => api.get('/api/admin/users').then((r) => r.data),
  moderation: () => api.get('/api/admin/moderation').then((r) => r.data),
  startSim: (key = 'demo') => api.post(`/api/matches/${key}/simulate`).then((r) => r.data),
  stopSim: (key = 'demo') => api.post(`/api/matches/${key}/simulate/stop`).then((r) => r.data),
  resetSim: (key = 'demo') => api.post(`/api/matches/${key}/simulate/reset`).then((r) => r.data),
  importHistoryMatch: (payload) => api.post('/api/admin/history/import', payload).then((r) => r.data),
};

export const arenaApi = {
  createRoom: (payload) => api.post('/api/arena/hand-cricket/rooms', payload).then((r) => r.data),
  quickMatch: () => api.post('/api/arena/hand-cricket/quick-match').then((r) => r.data),
  openRooms: () => api.get('/api/arena/hand-cricket/rooms').then((r) => r.data),
  getRoom: (code) => api.get(`/api/arena/hand-cricket/rooms/${code}`).then((r) => r.data),
  joinRoom: (code) => api.post(`/api/arena/hand-cricket/rooms/${code}/join`).then((r) => r.data),
  chooseRole: (code, choice) => api.post(`/api/arena/hand-cricket/rooms/${code}/toss`, { choice }).then((r) => r.data),
  playTurn: (code, number) => api.post(`/api/arena/hand-cricket/rooms/${code}/play`, { number }).then((r) => r.data),
  rematch: (code) => api.post(`/api/arena/hand-cricket/rooms/${code}/rematch`).then((r) => r.data),
  startQuiz: (difficulty) => api.post('/api/arena/quiz/start', { difficulty }).then((r) => r.data),
  answerQuiz: (matchId, payload) => api.post(`/api/arena/quiz/${matchId}/answer`, payload).then((r) => r.data),
  predictNextBall: (matchKey, outcome) =>
    api.post('/api/arena/next-ball/predict', { matchKey, outcome }).then((r) => r.data),
  myNextBall: () => api.get('/api/arena/next-ball/me').then((r) => r.data),
  challenge: () => api.get('/api/arena/challenge/question').then((r) => r.data),
  checkChallenge: (matchId, answer) =>
    api.post('/api/arena/challenge/check', { matchId, answer }).then((r) => r.data),
  leaderboard: () => api.get('/api/arena/leaderboard').then((r) => r.data),
  history: () => api.get('/api/arena/history').then((r) => r.data),
};

export const healthApi = {
  check: () => api.get('/api/health').then((r) => r.data),
};
