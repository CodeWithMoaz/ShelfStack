import { demoApiRequest } from "./demoApi";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");
export const DEMO_MODE =
  import.meta.env.VITE_DEMO_MODE === "true" ||
  (!import.meta.env.VITE_API_URL && import.meta.env.VITE_DEMO_MODE !== "false");

export const TOKEN_STORAGE_KEY = "shelfstack-token";
export const USER_STORAGE_KEY = "shelfstack-user";

const isPublicAuthRequest = (path) =>
  [
    "/auth/login",
    "/auth/signup",
    "/auth/forgot-password",
    "/auth/reset-password",
  ].includes(path.split("?")[0]);

export const apiRequest = async (path, options = {}) => {
  if (DEMO_MODE) {
    return demoApiRequest(path, options);
  }

  const headers = new Headers(options.headers || {});
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const publicAuthRequest = isPublicAuthRequest(path);

  if (token && !publicAuthRequest) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body:
      options.body === undefined
        ? undefined
        : typeof options.body === "string"
          ? options.body
          : JSON.stringify(options.body),
  });
  const responseText = await response.text();
  let result = null;

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = responseText;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token && !publicAuthRequest) {
      clearSession();
    }
    const message =
      typeof result === "string"
        ? result
        : result?.message || result?.error || `Request failed (${response.status}).`;
    throw new Error(message);
  }

  return result;
};

export const saveSession = (authResponse) => {
  if (!authResponse?.jwt || !authResponse?.user) {
    throw new Error("The server returned an invalid sign-in response.");
  }

  const user = authResponse.user;
  const safeUser = {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    profilePicture: user.profileImage || "",
    role: user.role,
  };

  localStorage.setItem(TOKEN_STORAGE_KEY, authResponse.jwt);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(safeUser));
  return safeUser;
};

export const updateSessionUser = (user) => {
  const currentUser = readSessionUser();
  if (!currentUser) {
    throw new Error("You must be signed in to update your profile.");
  }

  const updatedUser = {
    ...currentUser,
    email: user.email ?? currentUser.email,
    fullName: user.fullName ?? currentUser.fullName,
    phone: user.phone ?? "",
    profilePicture: user.profileImage ?? "",
  };
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
  window.dispatchEvent(new Event("shelfstack-session-updated"));
  return updatedUser;
};

export const recordWishlistAvailability = (wishlistItem) => {
  const user = readSessionUser();
  const book = wishlistItem?.book;
  if (!user?.id || !book?.id) return;

  const snapshotKey = `shelfstack-wishlist-availability-${user.id}`;
  const savedSnapshot = localStorage.getItem(snapshotKey);
  let snapshot = {};
  if (savedSnapshot) {
    try {
      snapshot = JSON.parse(savedSnapshot);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
      throw new Error("Saved wishlist availability data has an invalid format.");
    }
  }

  snapshot[book.id] = Number(book.availableCopies) || 0;
  localStorage.setItem(snapshotKey, JSON.stringify(snapshot));
  window.dispatchEvent(new Event("shelfstack-wishlist-updated"));
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem("shelfstack-demo-session");
  window.dispatchEvent(new Event("shelfstack-session-updated"));
};

export const readSessionUser = () => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const userJson = localStorage.getItem(USER_STORAGE_KEY);
  if (!token || !userJson) return null;

  try {
    return JSON.parse(userJson);
  } catch {
    clearSession();
    return null;
  }
};

export const isAdminUser = (user) =>
  String(user?.role || "").toUpperCase().includes("ADMIN");

export const getApiErrorMessage = (error, fallback) =>
  error instanceof Error ? error.message : fallback;
