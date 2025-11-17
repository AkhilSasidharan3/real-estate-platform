import StatusBadge from './StatusBadge'
import { palette, shadows } from '../theme'

export default function DealSelector({ deals, selectedId, onSelect }) {
  if (!deals?.length) {
    return <p style={{ color: palette.textSecondary }}>No deals available from API. Enter a deal ID manually to query the contract.</p>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {deals.map((deal) => {
        const isSelected = String(deal.id) === String(selectedId)
        return (
          <button
            key={deal.id}
            onClick={() => onSelect(deal.id)}
            style={{
              textAlign: 'left',
              borderRadius: 12,
              border: `1px solid ${isSelected ? palette.accent : palette.border}`,
              padding: 16,
              cursor: 'pointer',
              background: isSelected ? palette.highlight : palette.surface,
              color: palette.textPrimary,
              boxShadow: isSelected ? shadows.subtle : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong>Deal #{deal.id}</strong>
              <StatusBadge label={deal.status || 'Pending'} />
            </div>
            <div style={{ fontSize: 14, color: palette.textSecondary }}>{deal.propertyAddress}</div>
            <div style={{ fontSize: 12, color: palette.textMuted, marginTop: 6 }}>{deal.city} - {deal.priceEth} ETH</div>
          </button>
        )
      })}
    </div>
  )
}

