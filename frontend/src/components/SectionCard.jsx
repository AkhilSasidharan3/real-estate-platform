import { palette, shadows } from '../theme'

export default function SectionCard({ title, actions, children }) {
  return (
    <section
      style={{
        background: palette.surface,
        border: `1px solid ${palette.border}`,
        borderRadius: 12,
        padding: 20,
        marginBottom: 20,
        boxShadow: shadows.card
      }}
    >
      {(title || actions) && (
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            borderBottom: `1px solid ${palette.divider}`,
            paddingBottom: 8
          }}
        >
          <h3 style={{ margin: 0, color: palette.textPrimary }}>{title}</h3>
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}
