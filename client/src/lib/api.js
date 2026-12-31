import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL ? `${API_BASE_URL}/api` : '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const responseCache = new Map();

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

export async function cachedGet(url, config = {}, ttlMs = 15000) {
  const key = `${url}:${JSON.stringify(config.params || {})}`;
  const now = Date.now();
  const cached = responseCache.get(key);
  if (cached && now - cached.ts < ttlMs) {
    return { data: cached.data, fromCache: true };
  }
  const res = await api.get(url, config);
  responseCache.set(key, { data: res.data, ts: now });
  return { data: res.data, fromCache: false };
}

export function getStoredToken() {
  return localStorage.getItem('launchdesk_token') || sessionStorage.getItem('launchdesk_token') || '';
}

export function setStoredToken(token, rememberMe = true) {
  localStorage.removeItem('launchdesk_token');
  sessionStorage.removeItem('launchdesk_token');
  invalidateApiCache();
  if (token) {
    if (rememberMe) {
      localStorage.setItem('launchdesk_token', token);
    } else {
      sessionStorage.setItem('launchdesk_token', token);
    }
  }
}

export function getRssUrl() {
  return API_BASE_URL ? `${API_BASE_URL}/jobs.rss` : '/jobs.rss';
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.method && config.method.toLowerCase() !== 'get') {
    invalidateApiCache();
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
      setStoredToken('');
    }
    return Promise.reject(error);
  }
);
