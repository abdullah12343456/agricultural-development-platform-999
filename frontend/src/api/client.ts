import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { tokensStore } from '../auth/tokens';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const accessToken = tokensStore.getAccessToken();
  if (accessToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let isRefreshing = false;
let pending: Array<(token: string | null) => void> = [];

function subscribe(cb: (token: string | null) => void) {
  pending.push(cb);
}

function flush(token: string | null) {
  pending.forEach((cb) => cb(token));
  pending = [];
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as any;
    if (!original || original._retry) throw error;

    const status = error.response?.status;
    if (status !== 401) throw error;

    const refreshToken = tokensStore.getRefreshToken();
    if (!refreshToken) {
      tokensStore.clear();
      throw error;
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        subscribe((token) => {
          if (!token) return reject(error);
          original._retry = true;
          original.headers = original.headers || {};
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        });
      });
    }

    isRefreshing = true;
    try {
      const resp = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/auth/refresh`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );
      const newAccess = (resp.data as any).accessToken as string | undefined;
      if (!newAccess) throw error;

      tokensStore.setAccessToken(newAccess);
      flush(newAccess);

      original._retry = true;
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${newAccess}`;
      return api(original);
    } catch (e) {
      tokensStore.clear();
      flush(null);
      throw error;
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
