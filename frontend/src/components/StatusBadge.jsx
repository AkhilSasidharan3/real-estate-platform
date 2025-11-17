import { palette } from '../theme'

const colors = {
  Pending: '#f97316',
  Funded: '#16a34a',
  Active: '#2563eb',
  Completed: '#7c3aed',
  Cancelled: '#dc2626',
  Disputed: '#d97706'
}

export default function StatusBadge({ label }) {
  const color = colors[label] || palette.textSecondary
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        background: palette.badgeBackground,
        borderRadius: 999,
        padding: '4px 12px',
        border: `1px solid ${color}30`,
        color
      }}
    >
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
      {label}
    </span>
  )
}
