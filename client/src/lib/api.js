// API client for authentication and protected routes
import axios from "axios";
const notifyAuth = () => window.dispatchEvent(new Event("auth-change"));

// The one axios instance — every request in the client goes through it.
// Empty VITE_API_URL = same origin (the Vite dev proxy forwards /api to the
// server); set it when the client is served from a different origin.
export const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api`,
  withCredentials: true, // sends cookies on every request
  headers: { "Content-Type": "application/json" },
});

// Helper function to get token from localStorage
function getToken() {
  return localStorage.getItem("token");
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One refresh at a time: requests that 401 together all wait on the same call.
let refreshing = null;
function refreshAccessToken() {
  refreshing ??= api
    .post("/users/refresh")
    .then(({ data }) => {
      localStorage.setItem("token", data.accessToken);
      if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
      notifyAuth();
      return data.accessToken;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

// Access tokens are short-lived: on a 401, refresh once and retry the request.
// If the refresh cookie is gone too, send the team to log in again rather than
// letting the story quietly fall back to unsaved, browser-only progress.
api.interceptors.response.use(null, async (error) => {
  if (error.response?.data?.code === "PASSWORD_CHANGE_REQUIRED" && window.location.pathname !== "/change-password") window.location.replace("/change-password");
  const request = error.config;
  const isAuthCall = /^\/users\/(login|register|refresh|logout)/.test(
    request?.url || ""
  );
  if (
    error.response?.status !== 401 ||
    !getToken() ||
    request._retried ||
    isAuthCall
  ) {
    throw error;
  }

  request._retried = true;
  try {
    await refreshAccessToken();
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    notifyAuth();
    window.location.href = "/login";
    throw error;
  }
  return api(request); // the request interceptor attaches the new token
});

// Helper to extract a readable message from an axios error
function errorMessage(error) {
  return (
    error.response?.data?.message || error.message || "Something went wrong"
  );
}

// Register a new team
export async function register(formData) {
  const payload = {
    teamId: formData.teamId,
    password: formData.password,
    teamLeader: {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      registrationNumber: formData.registrationNumber,
      institute: formData.institute,
      delegateId: formData.delegateId,
    },
  };

  // Only add player2 if at least one field is filled
  const hasPlayer2Data =
    formData.playerTwoName ||
    formData.playerTwoEmail ||
    formData.playerTwoPhone ||
    formData.playerTwoRegistrationNumber ||
    formData.playerTwoInstitute ||
    formData.playerTwoDelegateId;

  if (hasPlayer2Data) {
    payload.player2 = {
      name: formData.playerTwoName,
      email: formData.playerTwoEmail,
      phone: formData.playerTwoPhone,
      registrationNumber: formData.playerTwoRegistrationNumber,
      institute: formData.playerTwoInstitute,
      delegateId: formData.playerTwoDelegateId,
    };
  }

  try {
    const { data } = await api.post("/users/register", payload);

    if (data.accessToken) localStorage.setItem("token", data.accessToken);
    if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    notifyAuth();

    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}

// Login with email/teamId and password
export async function login(email, password) {
  try {
    const { data } = await api.post("/users/login", { email, password });

    if (data.accessToken) localStorage.setItem("token", data.accessToken);
    if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
    notifyAuth();

    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}

// Get current user info
export async function getMe() {
  const token = getToken();

  if (!token) throw new Error("No authentication token found");

  try {
    const { data } = await api.get("/users/me");

    if (data.user) localStorage.setItem("user", JSON.stringify(data.user));

    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}

// Logout
export async function logout() {
  try {
    await api.post("/users/logout");
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    // Always clear local storage even if API call fails
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    notifyAuth();
  }
}

// Forgot password — request reset email
export async function forgotPassword(email) {
  try {
    const { data } = await api.post("/users/forgot-password", { email });
    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}

// Verify reset token is still valid
export async function verifyResetToken(token) {
  try {
    const { data } = await api.get(`/users/verify-reset-token/${token}`);
    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}

// Reset password with valid token
export async function resetPassword(token, newPassword) {
  try {
    const { data } = await api.post(`/users/reset-password/${token}`, {
      newPassword,
    });
    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}

// Get live leaderboard
export async function getLeaderboard() {
  try {
    const { data } = await api.get("/users/leaderboard");
    return data;
  } catch (error) {
    throw new Error(errorMessage(error), { cause: error });
  }
}
