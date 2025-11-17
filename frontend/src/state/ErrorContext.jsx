import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { palette } from '../theme'

const ErrorContext = createContext(null)

export function ErrorProvider({ children }) {
  const [message, setMessage] = useState('')

  const showError = useCallback((text) => {
    setMessage(text || 'Something went wrong.')
  }, [])

  const clearError = useCallback(() => setMessage(''), [])

  const value = useMemo(() => ({ message, showError, clearError }), [message, showError, clearError])

  return (
    <ErrorContext.Provider value={value}>
      {children}
      {message && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15,23,42,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <div
            style={{
              background: palette.surface,
              borderRadius: 12,
              padding: 24,
              maxWidth: 420,
              width: '90%',
              boxShadow: '0 20px 60px rgba(15,23,42,0.4)',
              border: `1px solid ${palette.border}`
            }}
          >
            <h3 style={{ marginTop: 0, color: palette.textPrimary }}>Something went wrong</h3>
            <p style={{ color: palette.textSecondary }}>{message}</p>
            <button
              onClick={clearError}
              style={{
                background: palette.accent,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 16px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </ErrorContext.Provider>
  )
}

export function useErrorDialog() {
  const ctx = useContext(ErrorContext)
  if (!ctx) throw new Error('useErrorDialog must be used within ErrorProvider')
  return ctx
}

