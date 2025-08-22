import { defineStore } from 'pinia';
import axios from 'axios';

const api = axios.create({ baseURL: (import.meta as any).env.VITE_API_BASE || '/api' });

export const useAuthStore = defineStore('auth', {
  state: () => ({ token: localStorage.getItem('token') || '', user: null as any, permissions: [] as string[] }),
  actions: {
    async login(username: string, password: string) {
      const res = await api.post('/v1/auth/login', { username, password });
      if (res.data?.data?.accessToken) {
        this.token = res.data.data.accessToken;
        this.user = res.data.data.user;
        this.permissions = res.data.data.permissions;
        localStorage.setItem('token', this.token);
        api.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
      }
    },
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
  return config;
});

api.interceptors.response.use(undefined, (err) => {
  if (err.response?.status === 401) {
    localStorage.removeItem('token');
    location.href = '/school/login';
  }
  return Promise.reject(err);
});

export default api;
