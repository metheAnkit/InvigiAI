import axios from 'axios'

const authStorageKey = 'invigiai-auth'

const PRODUCTION_BACKEND_URL = 'https://invigiai-backend.onrender.com'

const isLocalHost = hostname =>
  /^(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/i.test(
    hostname || ''
  )

const defaultBackendOrigin =
  typeof window !== 'undefined'
    ? isLocalHost(window.location.hostname)
      ? `${window.location.protocol}//${window.location.hostname}:5000`
      : PRODUCTION_BACKEND_URL
    : 'http://localhost:5000'

const configuredApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
const normalizedApiBaseUrl = configuredApiUrl
  ? configuredApiUrl.endsWith('/api')
    ? configuredApiUrl
    : `${configuredApiUrl}/api`
  : `${defaultBackendOrigin}/api`

const api = axios.create({
  baseURL: normalizedApiBaseUrl
})

export const setAuthToken = token => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`
    return
  }

  delete api.defaults.headers.common.Authorization
}

export const getStoredAuth = () => {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const stored = window.localStorage.getItem(authStorageKey)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

export const saveStoredAuth = auth => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(authStorageKey, JSON.stringify(auth))
  setAuthToken(auth.token)
  window.dispatchEvent(new Event('auth-changed'))
}

export const updateStoredUser = user => {
  const current = getStoredAuth()

  if (!current?.token) {
    return
  }

  saveStoredAuth({ ...current, user })
}

export const clearStoredAuth = () => {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(authStorageKey)
  setAuthToken(null)
  window.dispatchEvent(new Event('auth-changed'))
}

const storedAuth = getStoredAuth()

if (storedAuth?.token) {
  setAuthToken(storedAuth.token)
}

export default api
