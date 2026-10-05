import { refreshToken, isTokenExpired } from './api'

let refreshTimer = null

// Start automatic token refresh
export function startTokenRefresh() {
  // Clear any existing timer
  if (refreshTimer) {
    clearInterval(refreshTimer)
  }

  // Check every 5 minutes if token needs refresh
  refreshTimer = setInterval(async () => {
    if (isTokenExpired()) {
      try {
        await refreshToken()
        console.log('Token refreshed successfully')
      } catch (error) {
        console.error('Token refresh failed:', error)
        // Redirect to login if refresh fails
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
  }, 5 * 60 * 1000) // Check every 5 minutes
}

// Stop automatic token refresh
export function stopTokenRefresh() {
  if (refreshTimer) {
    clearInterval(refreshTimer)
    refreshTimer = null
  }
}
