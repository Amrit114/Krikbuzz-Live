import { create } from 'zustand';
import { authApi } from '../services/api';

function loadStoredUser() {
  try {
    const raw = localStorage.getItem('krikbuzz_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create((set) => ({
  token: localStorage.getItem('krikbuzz_token') || null,
  user: loadStoredUser(),
  loading: false,

  setSession: (data) => {
    const token = data.token || data.accessToken;
    const user = data.user || {
      id: data.userId,
      name: data.displayName,
      displayName: data.displayName,
      email: data.email,
      role: data.role,
    };
    localStorage.setItem('krikbuzz_token', token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(user));
    set({ token, user });
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      const data = await authApi.login({ email, password });
      useAuthStore.getState().setSession(data);
      return data;
    } finally {
      set({ loading: false });
    }
  },

  signup: async (name, email, password) => {
    set({ loading: true });
    try {
      const data = await authApi.signup({ name, displayName: name, email, password });
      useAuthStore.getState().setSession(data);
      return data;
    } finally {
      set({ loading: false });
    }
  },

  logout: () => {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    set({ token: null, user: null });
  },
}));
