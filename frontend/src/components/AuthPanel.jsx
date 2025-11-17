import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../state/AuthContext'
import { palette } from '../theme'

export default function AuthPanel() {
  const { user, login, logout, loadingUser } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(event) {
      if (!containerRef.current) return
      if (!containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.email || !form.password) return
    setSubmitting(true)
    setError('')
    try {
      await login({ email: form.email, password: form.password })
      setForm({ email: '', password: '' })
      setOpen(false)
    } catch (err) {
      setError(err?.message || 'Login failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (user) {
    return (
      <div style={{ position: 'relative', minWidth: 200 }} ref={containerRef}>
        <button
          onClick={() => setOpen((prev) => !prev)}
          style={{
            background: palette.surface,
            color: palette.textPrimary,
            border: `1px solid ${palette.border}`,
            borderRadius: 999,
            padding: '8px 16px',
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          {user.email}
        </button>
        {open && (
          <div
            style={{
              position: 'absolute',
              right: 0,
              marginTop: 8,
              background: palette.surface,
              border: `1px solid ${palette.border}`,
              borderRadius: 12,
              padding: 16,
              minWidth: 240,
              boxShadow: '0 10px 24px rgba(15, 23, 42, 0.15)'
            }}
          >
            <div style={{ fontSize: 12, color: palette.textMuted }}>Signed in</div>
            <div style={{ fontWeight: 600, color: palette.textPrimary }}>{user.email}</div>
            <div style={{ fontSize: 12, color: palette.textSecondary, margin: '4px 0 12px' }}>Role: {user.role}</div>
            <button
              onClick={logout}
              style={{ width: '100%', background: palette.danger, border: 'none', color: '#fff', borderRadius: 8, padding: '8px 12px', cursor: 'pointer' }}
            >
              Log out
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ position: 'relative', minWidth: 200 }} ref={containerRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        style={{
          background: palette.accent,
          color: '#fff',
          border: 'none',
          borderRadius: 999,
          padding: '8px 16px',
          cursor: 'pointer',
          fontWeight: 600
        }}
      >
        Sign in
      </button>

      {open && (
        <form
          onSubmit={handleSubmit}
          style={{
            position: 'absolute',
            right: 0,
            marginTop: 8,
            background: palette.surface,
            border: `1px solid ${palette.border}`,
            borderRadius: 12,
            padding: 16,
            minWidth: 260,
            display: 'grid',
            gap: 8,
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.15)'
          }}
        >
          <div style={{ fontWeight: 600, color: palette.textPrimary }}>Sign in</div>
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            style={{ padding: 8, borderRadius: 8, border: `1px solid ${palette.border}`, background: palette.surfaceAlt }}
          />
          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            style={{ padding: 8, borderRadius: 8, border: `1px solid ${palette.border}`, background: palette.surfaceAlt }}
          />
          {error && <div style={{ fontSize: 12, color: palette.danger }}>{error}</div>}
          <button
            type="submit"
            disabled={submitting || loadingUser}
            style={{
              background: palette.accent,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 12px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting || loadingUser ? 0.6 : 1
            }}
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      )}
    </div>
  )
}
