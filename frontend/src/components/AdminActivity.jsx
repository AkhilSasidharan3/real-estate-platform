import SectionCard from './SectionCard'
import { palette } from '../theme'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString()
  } catch (err) {
    return iso
  }
}

export default function AdminActivity({ activity }) {
  return (
    <SectionCard title="Admin Activity">
      {!activity?.length && <p style={{ color: palette.textSecondary }}>No recent admin events.</p>}
      {activity?.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activity.map((entry) => (
            <div
              key={entry.id}
              style={{
                background: palette.surfaceAlt,
                border: `1px solid ${palette.border}`,
                borderRadius: 10,
                padding: 14
              }}
            >
              <div style={{ fontSize: 12, color: palette.textMuted, marginBottom: 4 }}>{formatDate(entry.timestamp)}</div>
              <div style={{ color: palette.textPrimary }}>{entry.message}</div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}
