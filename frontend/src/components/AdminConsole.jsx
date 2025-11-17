import { useState } from 'react'
import AdminActivity from './AdminActivity'
import ContractActions from './ContractActions'
import { palette } from '../theme'
import { createUserAccount } from '../lib/api'

export default function AdminConsole({
  adminActivity,
  selectedDealId,
  createDealOnChain,
  fundDealOnChain,
  cancelDealOnChain,
  raiseDisputeOnChain,
  resolveDisputeOnChain,
  onCreateNotification,
  readOnly,
  user
}) {
  const [userForm, setUserForm] = useState({ email: '', password: '', role: 'buyer', walletAddress: '' })
  const [creatingUser, setCreatingUser] = useState(false)
  const [userMessage, setUserMessage] = useState('')
  const [notifForm, setNotifForm] = useState({ dealId: '', type: 'info', message: '' })
  const [creatingNotif, setCreatingNotif] = useState(false)
  const [notifMessage, setNotifMessage] = useState('')

  async function handleCreateUser(event) {
    event.preventDefault()
    setUserMessage('')
    if (!userForm.email || !userForm.password) {
      setUserMessage('Email and password are required.')
      return
    }
    setCreatingUser(true)
    try {
      await createUserAccount(userForm)
      setUserMessage('User created successfully.')
      setUserForm({ email: '', password: '', role: 'buyer', walletAddress: '' })
    } catch (err) {
      setUserMessage(err?.message || 'Failed to Create User.')
    } finally {
      setCreatingUser(false)
    }
  }

  async function handleCreateNotification(event) {
    event.preventDefault()
    setNotifMessage('')
    const targetDeal = notifForm.dealId || selectedDealId
    if (!targetDeal) {
      setNotifMessage('Provide a deal ID or select a deal first.')
      return
    }
    if (!notifForm.message) {
      setNotifMessage('Notification message is required.')
      return
    }
    setCreatingNotif(true)
    try {
      await onCreateNotification?.(targetDeal, { message: notifForm.message, type: notifForm.type })
      setNotifMessage('Notification sent.')
      setNotifForm({ dealId: '', type: 'info', message: '' })
    } catch (err) {
      setNotifMessage(err?.message || 'Failed to send notification.')
    } finally {
      setCreatingNotif(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div
        style={{
          background: palette.surface,
          borderRadius: 12,
          border: `1px solid ${palette.border}`,
          padding: 18
        }}
      >
        <h3 style={{ marginTop: 0, color: palette.textPrimary }}>Create Platform User</h3>
        <p style={{ color: palette.textSecondary, marginTop: 0 }}>Provision buyer/seller/arbitrator logins. Share the credentials securely.</p>
        <form onSubmit={handleCreateUser} style={{ display: 'grid', gap: 12 }}>
          <input
            type="email"
            placeholder="Email"
            value={userForm.email}
            onChange={(e) => setUserForm((prev) => ({ ...prev, email: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
          />
          <input
            type="password"
            placeholder="Temporary password"
            value={userForm.password}
            onChange={(e) => setUserForm((prev) => ({ ...prev, password: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
          />
          <select
            value={userForm.role}
            onChange={(e) => setUserForm((prev) => ({ ...prev, role: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
          >
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
            <option value="arbitrator">Arbitrator</option>
            <option value="admin">Admin</option>
            <option value="platform">Platform</option>
          </select>
          <input
            type="text"
            placeholder="Wallet address (optional)"
            value={userForm.walletAddress}
            onChange={(e) => setUserForm((prev) => ({ ...prev, walletAddress: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
          />
          {userMessage && <div style={{ fontSize: 12, color: palette.textSecondary }}>{userMessage}</div>}
          <button
            type="submit"
            disabled={creatingUser}
            style={{
              background: palette.accent,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              cursor: creatingUser ? 'not-allowed' : 'pointer',
              opacity: creatingUser ? 0.6 : 1
            }}
          >
            {creatingUser ? 'Creating...' : 'Create User'}
          </button>
        </form>
      </div>

      <div
        style={{
          background: palette.surface,
          borderRadius: 12,
          border: `1px solid ${palette.border}`,
          padding: 18
        }}
      >
        <h3 style={{ marginTop: 0, color: palette.textPrimary }}>Send Deal Notification</h3>
        <p style={{ color: palette.textSecondary, marginTop: 0 }}>
          Post a reminder or milestone update. Leave Deal ID blank to target the currently selected deal.
        </p>
        <form onSubmit={handleCreateNotification} style={{ display: 'grid', gap: 10 }}>
          <input
            type="text"
            placeholder={`Deal ID (selected: ${selectedDealId || 'none'})`}
            value={notifForm.dealId}
            onChange={(e) => setNotifForm((prev) => ({ ...prev, dealId: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
          />
          <select
            value={notifForm.type}
            onChange={(e) => setNotifForm((prev) => ({ ...prev, type: e.target.value }))}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}` }}
          >
            <option value="info">Info</option>
            <option value="milestone">Milestone</option>
            <option value="reminder">Reminder</option>
          </select>
          <textarea
            placeholder="Notification message"
            value={notifForm.message}
            onChange={(e) => setNotifForm((prev) => ({ ...prev, message: e.target.value }))}
            rows={3}
            style={{ padding: 10, borderRadius: 8, border: `1px solid ${palette.border}`, resize: 'vertical' }}
          />
          {notifMessage && <div style={{ fontSize: 12, color: palette.textSecondary }}>{notifMessage}</div>}
          <button
            type="submit"
            disabled={creatingNotif}
            style={{
              background: palette.success,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 16px',
              cursor: creatingNotif ? 'not-allowed' : 'pointer',
              opacity: creatingNotif ? 0.6 : 1
            }}
          >
            {creatingNotif ? 'Sending...' : 'Send Notification'}
          </button>
        </form>
      </div>

      <AdminActivity activity={adminActivity} />

      <ContractActions
        selectedDealId={selectedDealId}
        onCreateDeal={createDealOnChain}
        onFundDeal={fundDealOnChain}
        onCancelDeal={cancelDealOnChain}
        onRaiseDispute={raiseDisputeOnChain}
        onResolveDispute={resolveDisputeOnChain}
        readOnly={readOnly}
      />
    </div>
  )
}
