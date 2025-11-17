import { palette, shadows } from '../theme'

export default function StatsGrid({ stats }) {
  if (!stats?.length) return null
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 16
      }}
    >
      {stats.map(({ label, value, accent }) => (
        <div
          key={label}
          style={{
            background: palette.surface,
            borderRadius: 12,
            padding: '16px 18px',
            border: `1px solid ${palette.border}`,
            boxShadow: shadows.subtle
          }}
        >
          <div style={{ fontSize: 12, color: palette.textMuted, textTransform: 'uppercase', letterSpacing: 0.6 }}>{label}</div>
          <div style={{ fontSize: 24, fontWeight: 600, marginTop: 6, color: accent || palette.textPrimary }}>{value}</div>
        </div>
      ))}
    </div>
  )
}
