import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE || "/api";

let accessToken: string | null = null;

export const tokenStorage = {
  setAccess(token: string | null) {
    accessToken = token;
  },
  getAccess() {
    return accessToken;
  },
  setRefresh(token: string | null) {
    if (token) {
      localStorage.setItem("courier_refresh_token", token);
    } else {
      localStorage.removeItem("courier_refresh_token");
    }
  },
  getRefresh() {
    return localStorage.getItem("courier_refresh_token");
  },
  clear() {
    accessToken = null;
    localStorage.removeItem("courier_refresh_token");
  }
};

export const api = axios.create({
  baseURL: API_BASE
});

let isRefreshing = false;
let pending: Array<(token: string | null) => void> = [];

function subscribe(cb: (token: string | null) => void) {
  pending.push(cb);
}

function notify(token: string | null) {
  pending.forEach((cb) => cb(token));
  pending = [];
}

api.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original?._retry) {
      return Promise.reject(error);
    }

    const refresh = tokenStorage.getRefresh();
    if (!refresh) {
      tokenStorage.clear();
      window.location.href = "/courier/login";
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        subscribe((token) => {
          if (!token) {
            reject(error);
            return;
          }
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        });
      });
    }

    original._retry = true;
    isRefreshing = true;
    try {
      const resp = await api.post<{ access: string }>("/courier/auth/refresh", { refresh });
      tokenStorage.setAccess(resp.data.access);
      notify(resp.data.access);
      original.headers.Authorization = `Bearer ${resp.data.access}`;
      return api(original);
    } catch (refreshError) {
      notify(null);
      tokenStorage.clear();
      window.location.href = "/courier/login";
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
