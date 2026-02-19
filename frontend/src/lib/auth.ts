export function getAccessToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_access");
}

export function getRefreshToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_refresh");
}

export function logout() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("admin_access");
  localStorage.removeItem("admin_refresh");
}
