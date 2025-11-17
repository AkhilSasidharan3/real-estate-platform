import StatusBadge from './StatusBadge'
import { palette, shadows } from '../theme'

export default function DealSummary({ dealMeta, statusSummary, account, readOnly }) {
  if (!dealMeta && !statusSummary) {
    return <p style={{ color: palette.textSecondary }}>Select a deal to view on-chain status.</p>
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: '0 0 4px', color: palette.textPrimary }}>Deal #{dealMeta?.id || '-'}</h2>
          {dealMeta && (
            <div style={{ fontSize: 14, color: palette.textSecondary }}>
              {dealMeta.propertyAddress} - {dealMeta.city}
            </div>
          )}
        </div>
        {statusSummary && <StatusBadge label={statusSummary.statusLabel} />}
      </div>

      {dealMeta && (
        <div style={{ fontSize: 13, color: palette.textSecondary, background: palette.surfaceAlt, padding: 12, borderRadius: 10, border: `1px solid ${palette.border}` }}>
          Buyer: {dealMeta.buyer}<br />
          Seller: {dealMeta.seller}
        </div>
      )}

      {statusSummary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
          <div style={{ background: palette.surfaceAlt, borderRadius: 10, padding: 14, border: `1px solid ${palette.border}`, boxShadow: shadows.subtle }}>
            <div style={{ fontSize: 12, color: palette.textMuted }}>Total</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: palette.textPrimary }}>{statusSummary.totalEth} ETH</div>
          </div>
          <div style={{ background: palette.surfaceAlt, borderRadius: 10, padding: 14, border: `1px solid ${palette.border}`, boxShadow: shadows.subtle }}>
            <div style={{ fontSize: 12, color: palette.textMuted }}>Funded</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: palette.textPrimary }}>{statusSummary.fundedEth} ETH</div>
          </div>
          <div style={{ background: palette.surfaceAlt, borderRadius: 10, padding: 14, border: `1px solid ${palette.border}`, boxShadow: shadows.subtle }}>
            <div style={{ fontSize: 12, color: palette.textMuted }}>Remaining</div>
            <div style={{ fontSize: 20, fontWeight: 600, color: palette.textPrimary }}>{statusSummary.remainingBalance} ETH</div>
          </div>
        </div>
      )}

      <div style={{ fontSize: 12, color: palette.textMuted }}>
        Connected wallet: {account || (readOnly ? 'read-only' : '(not connected)')}
      </div>
    </div>
  )
}
