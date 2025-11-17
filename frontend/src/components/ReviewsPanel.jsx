import { useState } from 'react'
import SectionCard from './SectionCard'
import { palette } from '../theme'
import { useErrorDialog } from '../state/ErrorContext'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString()
  } catch (err) {
    return iso
  }
}

function renderStars(count) {
  const base = Math.max(0, Math.min(5, Number(count) || 0))
  const filled = '★'.repeat(base)
  const empty = '☆'.repeat(5 - base)
  return (
    <span style={{ color: palette.warning, fontSize: 16 }}>
      {filled}
      <span style={{ color: palette.border }}>{empty}</span>
    </span>
  )
}

export default function ReviewsPanel({ dealId, reviews, onSubmitReview, loading, readOnly, account }) {
  const [form, setForm] = useState({ reviewer: '', rating: 5, comment: '' })
  const [submitting, setSubmitting] = useState(false)
  const { showError } = useErrorDialog()

  async function handleSubmit(event) {
    event.preventDefault()
    if (!dealId || !form.comment || readOnly) return
    setSubmitting(true)
    try {
      await onSubmitReview(dealId, {
        reviewer: form.reviewer || account || 'User',
        rating: Number(form.rating) || 0,
        comment: form.comment
      })
      setForm({ reviewer: '', rating: 5, comment: '' })
    } catch (err) {
      showError(err?.message || 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SectionCard title="Ratings & Reviews">
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'grid',
          gap: 12,
          background: palette.surfaceAlt,
          borderRadius: 10,
          padding: 16,
          marginBottom: 20,
          border: `1px solid ${palette.border}`
        }}
      >
        <div style={{ display: 'grid', gap: 8 }}>
          <label style={{ fontSize: 12, color: palette.textMuted }}>Reviewer Name</label>
          <input
            value={form.reviewer}
            onChange={(e) => setForm((prev) => ({ ...prev, reviewer: e.target.value }))}
            placeholder="Your name"
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}`, background: palette.surface, color: palette.textPrimary }}
          />
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          <label style={{ fontSize: 12, color: palette.textMuted }}>Rating</label>
          <input
            type="number"
            min="1"
            max="5"
            value={form.rating}
            onChange={(e) => setForm((prev) => ({ ...prev, rating: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}`, background: palette.surface, color: palette.textPrimary }}
          />
        </div>
        <div style={{ display: 'grid', gap: 8 }}>
          <label style={{ fontSize: 12, color: palette.textMuted }}>Comment</label>
          <textarea
            value={form.comment}
            onChange={(e) => setForm((prev) => ({ ...prev, comment: e.target.value }))}
            placeholder="Share your experience working with the other party."
            rows={3}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}`, background: palette.surface, color: palette.textPrimary, resize: 'vertical' }}
          />
        </div>
        <div>
          <button
            type="submit"
            disabled={submitting || !dealId || !form.comment || readOnly}
            style={{
              background: palette.success,
              border: 'none',
              padding: '10px 16px',
              borderRadius: 8,
              color: '#ffffff',
              fontWeight: 600,
              cursor: submitting ? 'not-allowed' : 'pointer',
              opacity: submitting ? 0.6 : 1
            }}
          >
            {submitting ? 'Submitting.' : 'Submit Review'}
          </button>
        </div>
      </form>

      {loading && <p style={{ color: palette.textSecondary }}>Loading reviews.</p>}
      {!loading && !reviews.length && <p style={{ color: palette.textSecondary }}>No reviews yet.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {reviews.map((review) => (
          <div
            key={review.id}
            style={{
              background: palette.surfaceAlt,
              borderRadius: 10,
              border: `1px solid ${palette.border}`,
              padding: 14
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <strong style={{ color: palette.textPrimary }}>{review.reviewer}</strong>
              {renderStars(review.rating)}
            </div>
            <div style={{ fontSize: 14, marginBottom: 6, color: palette.textPrimary }}>{review.comment}</div>
            <div style={{ fontSize: 12, color: palette.textMuted }}>{formatDate(review.createdAt)}</div>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}
