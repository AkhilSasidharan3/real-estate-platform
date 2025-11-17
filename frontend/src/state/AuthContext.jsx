import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchCurrentUser, loginRequest, onApiFallback, onApiRecovery, setAuthToken } from '../lib/api'

const STORAGE_KEY = 'rep-auth-token'
const AuthContext = createContext(null)

function useStableSet() {
  const [setState, setSetState] = useState(() => new Set())
  const add = useCallback((item) => {
    setSetState((prev) => {
      if (prev.has(item)) return prev
      const next = new Set(prev)
      next.add(item)
      return next
    })
  }, [])
  const remove = useCallback((item) => {
    setSetState((prev) => {
      if (!prev.has(item)) return prev
      const next = new Set(prev)
      next.delete(item)
      return next
    })
  }, [])
  return [setState, add, remove]
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY) || '')
  const [user, setUser] = useState(null)
  const [loadingUser, setLoadingUser] = useState(Boolean(token))
  const [fallbackResources, addFallback, removeFallback] = useStableSet()

  useEffect(() => {
    const unsubFallback = onApiFallback((resource) => addFallback(resource))
    const unsubRecovery = onApiRecovery((resource) => removeFallback(resource))
    return () => {
      unsubFallback()
      unsubRecovery()
    }
  }, [addFallback, removeFallback])

  useEffect(() => {
    let cancelled = false
    if (token) {
      localStorage.setItem(STORAGE_KEY, token)
      setAuthToken(token)
      setLoadingUser(true)
      fetchCurrentUser()
        .then((resp) => {
          if (cancelled) return
          setUser(resp?.user || resp)
        })
        .catch(() => {
          localStorage.removeItem(STORAGE_KEY)
          setAuthToken(null)
          setUser(null)
          setToken('')
        })
        .finally(() => {
          if (!cancelled) setLoadingUser(false)
        })
    } else {
      localStorage.removeItem(STORAGE_KEY)
      setAuthToken(null)
      setUser(null)
      setLoadingUser(false)
    }
    return () => {
      cancelled = true
    }
  }, [token])

  const login = useCallback(async ({ email, password }) => {
    try {
      const response = await loginRequest({ email, password })
      if (!response?.token) {
        throw new Error('Login failed')
      }
      setUser(response.user || null)
      setToken(response.token)
      return response.user
    } catch (err) {
      const message = err?.response?.data?.error || err?.message || 'Login failed'
      throw new Error(message)
    }
  }, [])

  const logout = useCallback(() => {
    setToken('')
    setUser(null)
    localStorage.removeItem(STORAGE_KEY)
    setAuthToken(null)
  }, [])

  const value = useMemo(() => ({
    user,
    token,
    login,
    logout,
    loadingUser,
    apiFallback: fallbackResources.size > 0,
    fallbackResources
  }), [user, token, login, logout, loadingUser, fallbackResources])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
