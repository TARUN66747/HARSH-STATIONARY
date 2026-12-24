import axios from 'axios'

export const AUTH_STORAGE_KEY = 'harsh_stationary_auth'

const readStoredToken = () => {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return typeof parsed?.token === 'string' && parsed.token ? parsed.token : null
  } catch {
    return null
  }
}

let currentToken = readStoredToken()

export const setAuthToken = (token) => {
  currentToken = token || null
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api'
})

api.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`
  }
  return config
})

export const getApiErrorMessage = (error, fallback = 'Something went wrong') => {
  return error?.response?.data?.error || error?.message || fallback
}

export default api