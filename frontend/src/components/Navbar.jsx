import React from 'react'
import { palette } from '../theme'
import AuthPanel from './AuthPanel'

export default function Navbar({ providerInfo, account, readOnly, hideSessionInfo = false }) {
  return (
    <nav
      style={{
        width: '100%',
        background: palette.surface,
        borderBottom: `1px solid ${palette.border}`,
        boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
        position: 'sticky',
        top: 0,
        zIndex: 20
      }}
    >
      <div
        style={{
          maxWidth: '100%',
          margin: '0 auto',
          padding: '18px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 24,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img
            src="/logo.png"
            alt="Real Estate Escrow logo"
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              objectFit: 'cover',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.12)'
            }}
          />
          <div>
            <h1 style={{ margin: 0, fontSize: 20, color: palette.textPrimary }}>Real Estate Escrow Dashboard</h1>
            {/* <p style={{ margin: '6px 0 0', color: palette.textSecondary, maxWidth: 560, fontSize: 14 }}>
              Monitor property deals, documents, and notifications with blockchain-backed escrow enforcing every milestone.
            </p> */}
          </div>
        </div>

        {!hideSessionInfo && (
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <div
              style={{
                background: palette.surfaceAlt,
                padding: 16,
                borderRadius: 12,
                border: `1px solid ${palette.border}`,
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
                fontSize: 13,
                color: palette.textSecondary
              }}
            >
              <span style={{ fontSize: 12, color: palette.textMuted }}>Provider</span>
              <strong style={{ color: palette.textPrimary }}>{providerInfo || '-'}</strong>
              <span style={{ fontSize: 12, color: palette.textMuted }}>Wallet</span>
              <span>{account || (readOnly ? 'read-only' : '(not connected)')}</span>
            </div>
            <AuthPanel />
          </div>
        )}
      </div>
    </nav>
  )
}
