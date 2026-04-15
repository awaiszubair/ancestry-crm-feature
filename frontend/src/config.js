// API Configuration
// In development, use the Vite proxy (/api) to avoid CORS issues
// In production, use /api since frontend and backend are served from same domain
const isDevelopment = import.meta.env.DEV || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))

export const API_URL = import.meta.env.VITE_API_URL || (isDevelopment ? '/api' : '/api')


// App version for localStorage invalidation on deployment
// Update this version string whenever you want to clear localStorage (e.g., on deployment)
export const APP_VERSION = '1.0.0'
