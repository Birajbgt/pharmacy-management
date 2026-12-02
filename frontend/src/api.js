const ACCESS_KEY = "pharmacy.access";
const REFRESH_KEY = "pharmacy.refresh";

export function saveTokens(tokens) {
  localStorage.setItem(ACCESS_KEY, tokens.access);
  localStorage.setItem(REFRESH_KEY, tokens.refresh);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function hasSession() {
  return Boolean(localStorage.getItem(ACCESS_KEY));
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem(REFRESH_KEY);
  if (!refresh) return false;
  const response = await fetch("/api/token/refresh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!response.ok) return false;
  const tokens = await response.json();
  localStorage.setItem(ACCESS_KEY, tokens.access);
  return true;
}

function errorText(data, fallback) {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  return Object.entries(data)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : value}`)
    .join(" ");
}

export async function api(path, options = {}, retry = true) {
  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem(ACCESS_KEY);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(path, { ...options, headers });
  if (response.status === 401 && retry && token && await refreshAccessToken()) {
    return api(path, options, false);
  }
  if (response.status === 401) {
    clearTokens();
    window.dispatchEvent(new Event("pharmacy:session-expired"));
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(errorText(data, `Request failed (${response.status})`));
  }
  return data;
}

export function jsonBody(value) {
  return JSON.stringify(value);
}

export function listData(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}
