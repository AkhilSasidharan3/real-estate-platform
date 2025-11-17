import { useState } from 'react'
import { palette } from '../theme'
import { useErrorDialog } from '../state/ErrorContext'

const fieldStyle = {
  width: '100%',
  padding: '8px 10px',
  borderRadius: 8,
  border: `1px solid ${palette.border}`,
  background: palette.surfaceAlt,
  color: palette.textPrimary,
  fontSize: 13
}

export default function ContractActions({
  selectedDealId,
  onCreateDeal,
  onFundDeal,
  onCancelDeal,
  onRaiseDispute,
  onResolveDispute,
  readOnly
}) {
  const [createForm, setCreateForm] = useState({
    dealId: '',
    propertyAddress: '',
    city: '',
    buyer: '',
    seller: '',
    arbitrator: '',
    totalEth: '',
    milestonesCsv: ''
  })
  const [fundAmount, setFundAmount] = useState('')
  const [resolveForm, setResolveForm] = useState({ sellerAmount: '', buyerAmount: '' })
  const [busy, setBusy] = useState('')
  const { showError } = useErrorDialog()

  const disabled = readOnly

  async function wrap(actionName, fn) {
    if (!fn) return
    try {
      setBusy(actionName)
      await fn()
    } catch (err) {
      showError(err?.reason || err?.message || 'Transaction failed.')
    } finally {
      setBusy('')
    }
  }

  const isBusy = (name) => busy === name

  return (
    <div style={{ background: palette.surface, border: `1px solid ${palette.border}`, borderRadius: 12, padding: 20 }}>
      <h3 style={{ marginTop: 0, color: palette.textPrimary }}>Contract Actions</h3>
      <p style={{ color: palette.textSecondary, fontSize: 13, marginBottom: 16 }}>
        These actions interact directly with the smart contract. You must connect a wallet with the appropriate role (platform, buyer, seller, or arbitrator).
      </p>

      <section style={{ marginBottom: 20 }}>
        <h4 style={{ margin: '0 0 8px', color: palette.textPrimary }}>Create Deal (platform)</h4>
        <div style={{ display: 'grid', gap: 8 }}>
          <input
            style={fieldStyle}
            placeholder="Deal ID"
            value={createForm.dealId}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, dealId: e.target.value }))}
          />
          <input
            style={fieldStyle}
            placeholder="Property address"
            value={createForm.propertyAddress}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, propertyAddress: e.target.value }))}
          />
          <input
            style={fieldStyle}
            placeholder="City"
            value={createForm.city}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, city: e.target.value }))}
          />
          <input
            style={fieldStyle}
            placeholder="Buyer address"
            value={createForm.buyer}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, buyer: e.target.value }))}
          />
          <input
            style={fieldStyle}
            placeholder="Seller address"
            value={createForm.seller}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, seller: e.target.value }))}
          />
          <input
            style={fieldStyle}
            placeholder="Arbitrator address"
            value={createForm.arbitrator}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, arbitrator: e.target.value }))}
          />
          <input
            style={fieldStyle}
            placeholder="Total ETH"
            value={createForm.totalEth}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, totalEth: e.target.value }))}
          />
          <textarea
            style={{ ...fieldStyle, minHeight: 70, resize: 'vertical' }}
            placeholder="Milestone amounts (comma-separated ETH, must sum to total)"
            value={createForm.milestonesCsv}
            onChange={(e) => setCreateForm((prev) => ({ ...prev, milestonesCsv: e.target.value }))}
          />
          <button
            style={{
              background: disabled ? palette.border : palette.accent,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled || isBusy('create') ? 0.6 : 1
            }}
            disabled={disabled || isBusy('create')}
            onClick={() => wrap('create', () => onCreateDeal?.({
              ...createForm,
              milestoneList: createForm.milestonesCsv
            }))}
          >
            {isBusy('create') ? 'Creating...' : 'Create Deal'}
          </button>
        </div>
      </section>

      <section style={{ marginBottom: 20 }}>
        <h4 style={{ margin: '0 0 8px', color: palette.textPrimary }}>Fund Deal (buyer)</h4>
        <div style={{ display: 'grid', gap: 8 }}>
          <input
            style={fieldStyle}
            placeholder="Deal ID"
            value={selectedDealId || ''}
            readOnly
          />
          <input
            style={fieldStyle}
            placeholder="Amount ETH"
            value={fundAmount}
            onChange={(e) => setFundAmount(e.target.value)}
          />
          <button
            style={{
              background: disabled ? palette.border : palette.success,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled || isBusy('fund') ? 0.6 : 1
            }}
            disabled={disabled || !selectedDealId || isBusy('fund')}
            onClick={() => wrap('fund', () => onFundDeal?.({ dealId: selectedDealId, amountEth: fundAmount }))}
          >
            {isBusy('fund') ? 'Funding...' : 'Fund Deal'}
          </button>
        </div>
      </section>

      <section style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            style={{
              flex: 1,
              minWidth: 140,
              background: palette.warning,
              color: '#000',
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled || isBusy('cancel') ? 0.6 : 1
            }}
            disabled={disabled || !selectedDealId || isBusy('cancel')}
            onClick={() => wrap('cancel', () => onCancelDeal?.(selectedDealId))}
          >
            {isBusy('cancel') ? 'Cancelling...' : 'Cancel Deal'}
          </button>

          <button
            style={{
              flex: 1,
              minWidth: 140,
              background: palette.danger,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              cursor: disabled ? 'not-allowed' : 'pointer',
              opacity: disabled || isBusy('dispute') ? 0.6 : 1
            }}
            disabled={disabled || !selectedDealId || isBusy('dispute')}
            onClick={() => wrap('dispute', () => onRaiseDispute?.(selectedDealId))}
          >
            {isBusy('dispute') ? 'Raising...' : 'Raise Dispute'}
          </button>
        </div>

        <div style={{ background: palette.surfaceAlt, padding: 12, borderRadius: 10, border: `1px solid ${palette.border}` }}>
          <div style={{ fontSize: 13, color: palette.textPrimary, marginBottom: 8 }}>Resolve Dispute (arbitrator)</div>
          <div style={{ display: 'grid', gap: 8 }}>
            <input
              style={fieldStyle}
              placeholder="Seller amount (ETH)"
              value={resolveForm.sellerAmount}
              onChange={(e) => setResolveForm((prev) => ({ ...prev, sellerAmount: e.target.value }))}
            />
            <input
              style={fieldStyle}
              placeholder="Buyer amount (ETH)"
              value={resolveForm.buyerAmount}
              onChange={(e) => setResolveForm((prev) => ({ ...prev, buyerAmount: e.target.value }))}
            />
            <button
              style={{
                background: disabled ? palette.border : palette.accent,
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '10px 14px',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled || isBusy('resolve') ? 0.6 : 1
              }}
              disabled={disabled || !selectedDealId || isBusy('resolve')}
              onClick={() => wrap('resolve', () => onResolveDispute?.({
                dealId: selectedDealId,
                sellerAmount: resolveForm.sellerAmount,
                buyerAmount: resolveForm.buyerAmount
              }))}
            >
              {isBusy('resolve') ? 'Resolving...' : 'Resolve Dispute'}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
