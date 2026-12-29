export function clearSession() {
  ["token", "username", "role", "expiresAt"].forEach((key) => localStorage.removeItem(key));
}

export const isTemporary = () => localStorage.getItem("role") === "temp";

export const timeLeft = () => Number(localStorage.getItem("expiresAt") || 0) - Date.now();
