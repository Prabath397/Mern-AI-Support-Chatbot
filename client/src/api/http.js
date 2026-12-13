import axios from "axios";

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
const apiBaseUrl = configuredApiBaseUrl?.replace(/\/index\.js\/?$/, "/api");
const usesVercelBackend = /^https?:\/\/[^/]+\.vercel\.app(?:\/|$)/i.test(
  apiBaseUrl || "",
);
const useVercelFunction =
  import.meta.env.PROD &&
  (!apiBaseUrl || !apiBaseUrl.startsWith("http") || usesVercelBackend);

export const api = axios.create({
  baseURL: useVercelFunction
    ? ""
    : apiBaseUrl ||
      (import.meta.env.PROD ? "/api" : "http://localhost:5000/api"),
});

if (useVercelFunction) {
  api.interceptors.request.use((config) => {
    const route = (config.url || "").replace(/^\/+/, "");
    config.url = "/api/index";
    config.params = { ...config.params, route };
    return config;
  });
}

export function attachAuthToken(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}
