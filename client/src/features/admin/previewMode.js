// A browser-only UI preview. It never authorizes backend requests.
export const adminPreviewEnabled = import.meta.env.DEV
  && import.meta.env.VITE_ADMIN_PREVIEW === 'true'
  && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
