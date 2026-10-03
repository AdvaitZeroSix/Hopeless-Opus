// API client for authentication and protected routes
const API_BASE = '/api';

// Helper function to get token from localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Helper function to handle API responses
async function handleResponse(response) {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  
  return data;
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

  const response = await fetch(`${API_BASE}/users/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Important: sends cookies
    body: JSON.stringify(payload),
  });

  const data = await handleResponse(response);
  
  // Store token and user data
  if (data.accessToken) {
    localStorage.setItem('token', data.accessToken);
  }
  if (data.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  
  return data;
}

// Login with email/teamId and password
export async function login(email, password) {
  const response = await fetch(`${API_BASE}/users/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Important: sends cookies
    body: JSON.stringify({ email, password }),
  });

  const data = await handleResponse(response);
  
  // Store token and user data
  if (data.accessToken) {
    localStorage.setItem('token', data.accessToken);
  }
  if (data.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  
  return data;
}

// Get current user info
export async function getMe() {
  const token = getToken();
  
  if (!token) {
    throw new Error('No authentication token found');
  }

  const response = await fetch(`${API_BASE}/users/me`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  const data = await handleResponse(response);
  
  // Update stored user data
  if (data.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  
  return data;
}

// Refresh access token
export async function refreshToken() {
  const response = await fetch(`${API_BASE}/users/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include', // Important: sends the refreshtoken cookie
  });

  const data = await handleResponse(response);
  
  // Store new token and user data
  if (data.accessToken) {
    localStorage.setItem('token', data.accessToken);
  }
  if (data.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  
  return data;
}

// Logout
export async function logout() {
  try {
    await fetch(`${API_BASE}/users/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    // Always clear local storage even if API call fails
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
}

// Helper to check if token is likely expired (client-side only)
export function isTokenExpired() {
  const token = getToken();
  if (!token) return true;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiresAt = payload.exp * 1000; // Convert to milliseconds
    return Date.now() >= expiresAt;
  } catch (error) {
    return true;
  }
}

// Forgot password — request reset email
export async function forgotPassword(email) {
  const response = await fetch(`${API_BASE}/users/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  return handleResponse(response)
}

// Verify reset token is still valid
export async function verifyResetToken(token) {
  const response = await fetch(`${API_BASE}/users/verify-reset-token/${token}`)
  return handleResponse(response)
}

// Reset password with valid token
export async function resetPassword(token, newPassword) {
  const response = await fetch(`${API_BASE}/users/reset-password/${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newPassword }),
  })
  return handleResponse(response)
}
