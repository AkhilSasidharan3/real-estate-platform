import { useState } from 'react'
import { palette } from '../theme'
import { useErrorDialog } from '../state/ErrorContext'

function Section({ title, children }) {
  return (
    <div style={{ border: `1px solid ${palette.border}`, borderRadius: 12, padding: 16, background: palette.surface }}>
      <h4 style={{ margin: '0 0 12px', color: palette.textPrimary }}>{title}</h4>
      {children}
    </div>
  )
}

export default function RoleActionsPanel({
  role,
  selectedDealId,
  onFundDeal,
  onCancelDeal,
  onRaiseDispute,
  onResolveDispute,
  readOnly
}) {
  const [fundAmount, setFundAmount] = useState('')
  const [sellerAmount, setSellerAmount] = useState('')
  const [buyerAmount, setBuyerAmount] = useState('')
  const [busy, setBusy] = useState('')
  const disabled = !selectedDealId || readOnly
  const { showError } = useErrorDialog()

  async function run(action, fn) {
    if (!fn) return
    try {
      setBusy(action)
      await fn()
    } catch (err) {
      showError(err?.message || 'Transaction failed.')
    } finally {
      setBusy('')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ color: palette.textSecondary }}>
        Acting as <strong>{role}</strong> for deal #{selectedDealId || 'n/a'}. Connect the matching wallet before running these actions.
      </div>

      {role === 'buyer' && (
        <>
          <Section title="Fund Deal">
            <input
              type="number"
              step="0.0001"
              min="0"
              placeholder="Amount in ETH"
              value={fundAmount}
              onChange={(e) => setFundAmount(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 8, border: `1px solid ${palette.border}`, marginBottom: 12 }}
              disabled={disabled}
            />
            <button
              onClick={() => run('fund', () => onFundDeal?.({ dealId: selectedDealId, amountEth: fundAmount }))}
              disabled={disabled || !fundAmount || busy === 'fund'}
              style={{
                background: palette.success,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 16px',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled || busy === 'fund' ? 0.6 : 1
              }}
            >
              {busy === 'fund' ? 'Funding...' : 'Fund Deal'}
            </button>
          </Section>

          <Section title="Cancel Deal">
            <button
              onClick={() => run('cancel', () => onCancelDeal?.(selectedDealId))}
              disabled={disabled || busy === 'cancel'}
              style={{
                background: palette.warning,
                color: '#000',
                border: 'none',
                borderRadius: 8,
                padding: '10px 16px',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled || busy === 'cancel' ? 0.6 : 1
              }}
            >
              {busy === 'cancel' ? 'Cancelling...' : 'Cancel Deal'}
            </button>
          </Section>
        </>
      )}

      {role === 'seller' && (
        <Section title="Raise Dispute">
          <button
            onClick={() => run('dispute', () => onRaiseDispute?.(selectedDealId))}
            disabled={disabled || busy === 'dispute'}
            style={{
              background: palette.danger,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled || busy === 'dispute' ? 0.6 : 1
            }}
          >
            {busy === 'dispute' ? 'Submitting...' : 'Raise Dispute'}
          </button>
        </Section>
      )}

      {role === 'arbitrator' && (
        <Section title="Resolve Dispute">
          <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
            <input
              type="number"
              step="0.0001"
              min="0"
              placeholder="Seller amount (ETH)"
              value={sellerAmount}
              onChange={(e) => setSellerAmount(e.target.value)}
              style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
              disabled={disabled}
            />
            <input
              type="number"
              step="0.0001"
              min="0"
              placeholder="Buyer amount (ETH)"
              value={buyerAmount}
              onChange={(e) => setBuyerAmount(e.target.value)}
              style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
              disabled={disabled}
            />
          </div>
          <button
            onClick={() => run('resolve', () => onResolveDispute?.({ dealId: selectedDealId, sellerAmount, buyerAmount }))}
            disabled={disabled || busy === 'resolve'}
            style={{
              background: palette.accent,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled || busy === 'resolve' ? 0.6 : 1
            }}
          >
            {busy === 'resolve' ? 'Resolving...' : 'Resolve Dispute'}
          </button>
        </Section>
      )}
    </div>
  )
}
