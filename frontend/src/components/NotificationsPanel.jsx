import SectionCard from './SectionCard'
import { palette } from '../theme'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString()
  } catch (err) {
    return iso
  }
}

const typeColors = {
  milestone: palette.accent,
  reminder: palette.warning,
  alert: palette.danger
}

export default function NotificationsPanel({ notifications, loading }) {
  return (
    <SectionCard title="Notifications">
      {loading && <p style={{ color: palette.textSecondary }}>Loading notifications…</p>}
      {!loading && !notifications.length && <p style={{ color: palette.textSecondary }}>No notifications yet.</p>}

      {!loading && notifications.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {notifications.map((note) => (
            <li
              key={note.id}
              style={{
                background: palette.surfaceAlt,
                padding: 14,
                borderRadius: 10,
                borderLeft: `4px solid ${typeColors[note.type] || palette.info}`,
                border: `1px solid ${palette.border}`
              }}
            >
              <div style={{ fontSize: 12, color: palette.textMuted }}>{formatDate(note.createdAt)}</div>
              <div style={{ fontSize: 15, marginTop: 6, color: palette.textPrimary }}>{note.message}</div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
