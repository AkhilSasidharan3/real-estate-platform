import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'
const apiClient = axios.create({ baseURL: API_BASE })

let authToken = null
export function setAuthToken(token) {
  authToken = token || null
  if (authToken) {
    apiClient.defaults.headers.common.Authorization = `Bearer ${authToken}`
  } else {
    delete apiClient.defaults.headers.common.Authorization
  }
}

const fallbackListeners = new Set()
const recoveryListeners = new Set()

function notifyFallback(resource, error) {
  for (const listener of fallbackListeners) {
    try {
      listener(resource, error)
    } catch (_) {}
  }
}

function notifyRecovery(resource) {
  for (const listener of recoveryListeners) {
    try {
      listener(resource)
    } catch (_) {}
  }
}

export function onApiFallback(listener) {
  fallbackListeners.add(listener)
  return () => fallbackListeners.delete(listener)
}

export function onApiRecovery(listener) {
  recoveryListeners.add(listener)
  return () => recoveryListeners.delete(listener)
}

function logFallback(resource, error) {
  if (import.meta.env.DEV) {
    console.warn(`[fallback:${resource}]`, error?.message || error)
  }
  notifyFallback(resource, error)
}

export async function fetchDeals() {
  try {
    const { data } = await apiClient.get('/api/deals')
    notifyRecovery('deals')
    return data
  } catch (error) {
    logFallback('deals', error)
    return []
  }
}

export async function fetchDocuments(dealId) {
  try {
    const { data } = await apiClient.get(`/api/deals/${dealId}/documents`)
    notifyRecovery('documents')
    return data
  } catch (error) {
    logFallback('documents', error)
    return []
  }
}

export async function uploadDocument(dealId, formData) {
  try {
    const { data } = await apiClient.post(`/api/deals/${dealId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return data
  } catch (error) {
    throw normalizeApiError(error)
  }
}

export async function fetchNotifications(dealId) {
  try {
    const { data } = await apiClient.get(`/api/deals/${dealId}/notifications`)
    notifyRecovery('notifications')
    return data
  } catch (error) {
    logFallback('notifications', error)
    return []
  }
}

export async function fetchReviews(dealId) {
  try {
    const { data } = await apiClient.get(`/api/deals/${dealId}/reviews`)
    notifyRecovery('reviews')
    return data
  } catch (error) {
    logFallback('reviews', error)
    return []
  }
}

export async function submitReview(dealId, payload) {
  try {
    const { data } = await apiClient.post(`/api/deals/${dealId}/reviews`, payload)
    return data
  } catch (error) {
    throw normalizeApiError(error)
  }
}

export async function fetchAdminActivity() {
  try {
    const { data } = await apiClient.get('/api/admin/activity')
    notifyRecovery('admin-activity')
    return data
  } catch (error) {
    logFallback('admin-activity', error)
    return []
  }
}

export async function saveDealMetadata(payload) {
  try {
    const { data } = await apiClient.post('/api/deals', payload)
    notifyRecovery('deals')
    return data
  } catch (error) {
    throw normalizeApiError(error)
  }
}

export async function createNotification(dealId, payload) {
  try {
    const { data } = await apiClient.post(`/api/deals/${dealId}/notifications`, payload)
    notifyRecovery('notifications')
    return data
  } catch (error) {
    throw normalizeApiError(error)
  }
}

export async function loginRequest(credentials) {
  const { data } = await apiClient.post('/api/auth/login', credentials)
  notifyRecovery('auth')
  return data
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/api/auth/me')
  notifyRecovery('auth')
  return data
}

export async function createUserAccount(payload) {
  try {
    const { data } = await apiClient.post('/api/admin/users', payload)
    notifyRecovery('auth')
    return data
  } catch (error) {
    throw normalizeApiError(error)
  }
}

export function normalizeApiError(error) {
  const message = error?.response?.data?.error || error?.message || 'Request failed'
  const detail = error?.response?.data?.detail
  const combined = detail ? `${message}: ${detail}` : message
  const err = new Error(combined)
  err.status = error?.response?.status
  err.payload = error?.response?.data
  return err
}

export { apiClient }
