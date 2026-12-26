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
      authProvider: data.authProvider || 'LOCAL',
      mustChangePassword: Boolean(data.mustChangePassword),
    };
    localStorage.setItem('krikbuzz_token', token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(user));
    set({ token, user });
    return user;
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
      const data = await authApi.login({ email, password });
      return useAuthStore.getState().setSession(data);
    } finally {
      set({ loading: false });
    }
  },

  signup: async (name, email, password) => {
    set({ loading: true });
    try {
      const data = await authApi.signup({ name, displayName: name, email, password });
      return useAuthStore.getState().setSession(data);
    } finally {
      set({ loading: false });
    }
  },

  loginWithGoogle: async (idToken) => {
    set({ loading: true });
    try {
      const data = await authApi.googleLogin(idToken);
      return useAuthStore.getState().setSession(data);
    } finally {
      set({ loading: false });
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    set({ loading: true });
    try {
      const data = await authApi.changePassword({ currentPassword, newPassword });
      return useAuthStore.getState().setSession(data);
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
