import axios from "axios";
import { API_BASE_URL } from "../config/env";

/**
 * Normalizes API path joining so we never produce double slashes or duplicate /api/api prefixes.
 */
export const buildApiUrl = (path = "") => {
  const base = API_BASE_URL.replace(/\/+$/, "");
  let cleanPath = String(path || "").trim();
  if (!cleanPath.startsWith("/")) {
    cleanPath = `/${cleanPath}`;
  }
  // Avoid accidental /api/api prefix when base already ends in /api
  if (base.endsWith("/api") && cleanPath.startsWith("/api/")) {
    cleanPath = cleanPath.slice(4);
  }
  return `${base}${cleanPath}`;
};

export const getAuthToken = () => {
  try {
    return localStorage.getItem("auth-token") || "";
  } catch {
    return "";
  }
};

export const clearAuthSession = () => {
  try {
    localStorage.removeItem("auth-token");
    localStorage.removeItem("user");
  } catch {
    // Ignore storage errors
  }
};

export const getAuthHeaders = (extra = {}) => {
  const token = getAuthToken();
  return {
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
          "auth-token": token,
        }
      : {}),
    ...extra,
  };
};

/**
 * Shared Axios instance for Wink & Wear API calls.
 * - Uses environment-specific base URL (never falls back from prod to localhost).
 * - Automatically attaches both Bearer token and legacy auth-token header.
 * - Does NOT auto-retry non-idempotent POST/PUT/DELETE order or payment requests.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers = config.headers || {};
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (!config.headers["auth-token"]) {
      config.headers["auth-token"] = token;
    }
  }
  // Prevent accidental /api/api duplication
  if (
    typeof config.baseURL === "string" &&
    config.baseURL.replace(/\/+$/, "").endsWith("/api") &&
    typeof config.url === "string" &&
    config.url.startsWith("/api/")
  ) {
    config.url = config.url.slice(4);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401) {
      clearAuthSession();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
