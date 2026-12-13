import axios from "axios";

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
const apiBaseUrl = configuredApiBaseUrl?.replace(/\/index\.js\/?$/, "/api");

export const api = axios.create({
  baseURL:
    apiBaseUrl ||
    (import.meta.env.PROD ? "/api" : "http://localhost:5000/api"),
});

export function attachAuthToken(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}
