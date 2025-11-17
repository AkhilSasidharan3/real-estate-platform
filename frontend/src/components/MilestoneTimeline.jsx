import { ethers } from 'ethers'
import SectionCard from './SectionCard'
import { palette } from '../theme'

function formatTimestamp(ts) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString()
}

export default function MilestoneTimeline({
  dealId,
  milestones,
  onRelease,
  releasing,
  readOnly
}) {
  const nextIndex = milestones.find((m) => !m.released)?.index ?? null

  async function handleRelease() {
    if (onRelease && nextIndex !== null) {
      await onRelease(dealId)
    }
  }

  return (
    <SectionCard
      title="Milestone Timeline"
      actions={
        <button
          onClick={handleRelease}
          disabled={readOnly || releasing || nextIndex === null}
          style={{
            background: readOnly ? palette.border : palette.accent,
            color: readOnly ? palette.textSecondary : '#ffffff',
            border: 'none',
            borderRadius: 8,
            padding: '8px 14px',
            cursor: readOnly || nextIndex === null ? 'not-allowed' : 'pointer',
            opacity: readOnly || nextIndex === null ? 0.6 : 1
          }}
        >
          {readOnly ? 'Connect wallet to release' : nextIndex === null ? 'All milestones released' : releasing ? 'Releasing…' : 'Release Next Milestone'}
        </button>
      }
    >
      {!milestones.length && <p style={{ color: palette.textSecondary }}>No milestones found for this deal on-chain.</p>}

      {milestones.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {milestones.map((milestone) => (
            <div
              key={milestone.index}
              style={{
                display: 'grid',
                gridTemplateColumns: '80px 1fr 160px',
                gap: 16,
                alignItems: 'center',
                background: palette.surfaceAlt,
                borderRadius: 10,
                padding: 16,
                border: milestone.released ? `1px solid ${palette.success}40` : `1px solid ${palette.border}`
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: palette.textMuted }}>Milestone</div>
                <div style={{ fontSize: 22, fontWeight: 600, color: palette.textPrimary }}>#{milestone.index + 1}</div>
              </div>

              <div>
                <div style={{ fontSize: 12, color: palette.textMuted }}>Amount</div>
                <div style={{ fontSize: 18, fontWeight: 500, color: palette.textPrimary }}>{ethers.formatEther(milestone.amount ?? 0n)} ETH</div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    color: milestone.released ? palette.success : palette.warning,
                    fontWeight: 600,
                    marginBottom: 4
                  }}
                >
                  {milestone.released ? 'Released' : 'Pending'}
                </div>
                <div style={{ fontSize: 12, color: palette.textSecondary }}>{milestone.released ? formatTimestamp(milestone.releasedAt) : 'Awaiting trigger'}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}
