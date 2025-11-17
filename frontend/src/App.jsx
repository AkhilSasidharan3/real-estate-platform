import React, { useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import { useAppContext } from './state/AppContext'
import { useAuth } from './state/AuthContext'
import { useDealData } from './hooks/useDealData'
import { palette } from './theme'
import { useErrorDialog } from './state/ErrorContext'

import DealSelector from './components/DealSelector'
import DealSummary from './components/DealSummary'
import StatsGrid from './components/StatsGrid'
import MilestoneTimeline from './components/MilestoneTimeline'
import DocumentsPanel from './components/DocumentsPanel'
import NotificationsPanel from './components/NotificationsPanel'
import ReviewsPanel from './components/ReviewsPanel'
import Navbar from './components/Navbar'
import AdminConsole from './components/AdminConsole'
import RoleActionsPanel from './components/RoleActionsPanel'

const REMEMBER_EMAIL_KEY = 'rep-remember-email'

export default function App() {
  const {
    providerInfo,
    account,
    readOnly,
    connectWallet,
    contractAddress,
    setContractAddress,
    error,
    setError,
    loadingContract
  } = useAppContext()

  const {
    deals,
    selectedDealId,
    setSelectedDealId,
    milestones,
    statusSummary,
    documents,
    notifications,
    reviews,
    adminActivity,
    loadingDocs,
    loadingReviews,
    loadingNotifications,
    handleUploadDocument,
    handleSubmitReview,
    handleReleaseMilestone,
    handleCreateNotification,
    createDealOnChain,
    fundDealOnChain,
    cancelDealOnChain,
    raiseDisputeOnChain,
    resolveDisputeOnChain,
    selectedDealMeta,
    refreshAdminActivity
  } = useDealData()

  const { apiFallback, fallbackResources, user, loadingUser, login } = useAuth()
  const { showError } = useErrorDialog()
  const fallbackList = useMemo(() => Array.from(fallbackResources || []), [fallbackResources])

  const [addressInput, setAddressInput] = useState(contractAddress)
  const [releasing, setReleasing] = useState(false)
  const [activeView, setActiveView] = useState('dashboard')
  const canViewAdmin = ['admin', 'platform'].includes(user?.role)
  const participantRole = ['buyer', 'seller', 'arbitrator'].includes(user?.role)
  const [signInForm, setSignInForm] = useState({ email: '', password: '' })
  const [signInError, setSignInError] = useState('')
  const [signInSubmitting, setSignInSubmitting] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  useEffect(() => {
    if (!canViewAdmin) {
      setActiveView('dashboard')
    }
  }, [canViewAdmin])

  useEffect(() => {
    if (canViewAdmin) {
      refreshAdminActivity()
    }
  }, [canViewAdmin, activeView, refreshAdminActivity])

  useEffect(() => {
    try {
      const storedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY)
      if (storedEmail) {
        setSignInForm((prev) => ({ ...prev, email: storedEmail }))
        setRememberMe(true)
      }
    } catch (err) {
      console.warn('Unable to read remembered email', err)
    }
  }, [])

  const stats = useMemo(() => {
    return [
      { label: 'Deals', value: deals.length || '0', accent: '#2563eb' },
      { label: 'Milestones', value: milestones.length || '0', accent: '#0ea5e9' },
      { label: 'Documents', value: documents.length || '0', accent: '#16a34a' },
      { label: 'Notifications', value: notifications.length || '0', accent: '#d97706' }
    ]
  }, [deals.length, milestones.length, documents.length, notifications.length])

  function applyContractAddress() {
    if (!addressInput) {
      setError?.('Enter a contract address to continue.')
      return
    }
    if (!ethers.isAddress(addressInput)) {
      setError?.('Enter a valid Ethereum address (0x...).')
      return
    }
    setError?.(null)
    setContractAddress(addressInput)
  }

  async function handleRelease() {
    if (!selectedDealId) return
    setReleasing(true)
    try {
      await handleReleaseMilestone(selectedDealId)
    } catch (err) {
      const message = err?.reason || err?.message || 'Failed to release milestone.'
      showError(message)
      setError?.(null)
    } finally {
      setReleasing(false)
    }
  }

  async function handleInlineSignIn(event) {
    event.preventDefault()
    if (!signInForm.email || !signInForm.password) return
    setSignInSubmitting(true)
    setSignInError('')
    try {
      await login({ email: signInForm.email, password: signInForm.password })
      setSignInForm({ email: '', password: '' })
      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_EMAIL_KEY, signInForm.email)
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_KEY)
        }
      } catch (err) {
        console.warn('Unable to persist remembered email', err)
      }
    } catch (err) {
      setSignInError(err?.message || 'Login failed')
    } finally {
      setSignInSubmitting(false)
    }
  }

  if (loadingUser) {
    return (
      <div style={{ background: palette.background, minHeight: '100vh', color: palette.textPrimary }}>
        <Navbar providerInfo={providerInfo} account={account} readOnly={readOnly} hideSessionInfo />
        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '48px 24px', textAlign: 'center' }}>
          <p style={{ color: palette.textSecondary }}>Loading your session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div
        style={{
          backgroundImage: "linear-gradient(rgba(15, 23, 42, 0.55), rgba(15, 23, 42, 0.55)), url('/pexels-sebastians-731082.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
          minHeight: '100vh',
          color: palette.textPrimary,
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <Navbar providerInfo={providerInfo} account={account} readOnly={readOnly} hideSessionInfo />
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 24px'
          }}
        >
          <div className="login-card" style={{ borderColor: palette.border }}>
            <div className="login-heading">
              <h2>Welcome back!</h2>
              <p>Please enter your login details</p>
            </div>
            <form onSubmit={handleInlineSignIn}>
              <div className="login-group">
                <input
                  type="email"
                  className="login-input"
                  placeholder="Email"
                  value={signInForm.email}
                  onChange={(e) => setSignInForm((prev) => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="login-group">
                <input
                  type="password"
                  className="login-input"
                  placeholder="Password"
                  value={signInForm.password}
                  onChange={(e) => setSignInForm((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
              </div>
              <div className="login-group login-links" style={{ display: 'none' }}>
                <label>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember Me
                </label>
              </div>
              {signInError && <div style={{ fontSize: 13, color: palette.danger, marginBottom: 16 }}>{signInError}</div>}
              <div className="login-group">
                <button
                  type="submit"
                  className="login-btn"
                  disabled={signInSubmitting || loadingUser}
                >
                  {signInSubmitting ? 'Signing in...' : 'LOGIN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: palette.background, minHeight: '100vh', color: palette.textPrimary }}>
      <Navbar
        providerInfo={providerInfo}
        account={account}
        readOnly={readOnly}
      />
      <div style={{ maxWidth: 1180, margin: '0 auto', padding: '32px 24px 80px' }}>

        {error && (
          <div
            style={{
              background: '#fee2e2',
              border: `1px solid ${palette.danger}`,
              color: palette.danger,
              borderRadius: 12,
              padding: 16,
              marginBottom: 24
            }}
          >
            {error}
          </div>
        )}

        {apiFallback && (
          <div
            style={{
              background: '#fef3c7',
              border: `1px solid ${palette.warning}`,
              color: palette.warning,
              borderRadius: 12,
              padding: 16,
              marginBottom: 24
            }}
          >
            Live API unreachable. Showing sample data for {fallbackList.join(', ') || 'selected resources'}.
          </div>
        )}

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto auto',
            gap: 16,
            alignItems: 'center',
            background: palette.surface,
            borderRadius: 12,
            border: `1px solid ${palette.border}`,
            padding: 20,
            marginBottom: 32,
            boxShadow: '0 12px 24px rgba(15, 23, 42, 0.08)'
          }}
        >
          <div>
            <label style={{ fontSize: 12, color: palette.textMuted }}>Escrow Contract Address</label>
            <input
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="0x..."
              style={{
                width: '100%',
                marginTop: 6,
                padding: 10,
                borderRadius: 8,
                border: `1px solid ${palette.border}`,
                background: palette.surfaceAlt,
                color: palette.textPrimary
              }}
            />
          </div>
          <button
            onClick={applyContractAddress}
            style={{
              background: '#7768ae',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              height: 42,
              cursor: 'pointer',
              opacity: loadingContract ? 0.6 : 1
            }}
            disabled={loadingContract}
          >
            {loadingContract ? 'Linking .' : 'Use Contract'}
          </button>
          <button
            onClick={() => connectWallet().catch(() => {})}
            style={{
              background: readOnly ? palette.border : palette.success,
              color: readOnly ? palette.textSecondary : '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '10px 14px',
              height: 42,
              cursor: readOnly ? 'not-allowed' : 'pointer',
              opacity: readOnly ? 0.6 : 1
            }}
            disabled={readOnly}
          >
            {readOnly ? 'Read-Only' : 'Connect Wallet'}
          </button>
        </section>

        <StatsGrid stats={stats} />

        {canViewAdmin && (
          <div style={{ marginTop: 24 }}>
            {['dashboard', 'admin'].map((view) => (
              <button
                key={view}
                onClick={() => setActiveView(view)}
                style={{
                  padding: '10px 18px',
                  borderRadius: 999,
                  border: view === activeView ? `2px solid ${palette.accent}` : `1px solid ${palette.border}`,
                  background: view === activeView ? palette.surface : palette.surfaceAlt,
                  color: palette.textPrimary,
                  marginRight: 12,
                  cursor: 'pointer'
                }}
              >
                {view === 'dashboard' ? 'Dashboard View' : 'Admin View'}
              </button>
            ))}
          </div>
        )}

        {activeView === 'dashboard' && (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(260px, 320px) 1fr',
                gap: 28,
                marginTop: 32
              }}
            >
              <aside>
                <h2 style={{ marginBottom: 16, color: palette.textPrimary }}>Deals</h2>
                <DealSelector
                  deals={deals}
                  selectedId={selectedDealId}
                  onSelect={setSelectedDealId}
                />
              </aside>

              <main style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div
                  style={{
                    background: palette.surface,
                    borderRadius: 12,
                    border: `1px solid ${palette.border}`,
                    padding: 24,
                    boxShadow: '0 10px 24px rgba(15, 23, 42, 0.06)'
                  }}
                >
                  <DealSummary
                    dealMeta={selectedDealMeta}
                    statusSummary={statusSummary}
                    account={account}
                    readOnly={readOnly}
                  />
                </div>

                <MilestoneTimeline
                  dealId={selectedDealId}
                  milestones={milestones}
                  onRelease={handleRelease}
                  releasing={releasing}
                  readOnly={readOnly}
                />
              </main>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 24,
                marginTop: 32
              }}
            >
              <DocumentsPanel
                dealId={selectedDealId}
                documents={documents}
                onUpload={handleUploadDocument}
                loading={loadingDocs}
                readOnly={readOnly}
              />

              <NotificationsPanel
                notifications={notifications}
                loading={loadingNotifications}
              />

              <ReviewsPanel
                dealId={selectedDealId}
                reviews={reviews}
                onSubmitReview={handleSubmitReview}
                loading={loadingReviews}
                readOnly={readOnly}
                account={account}
              />
            </div>
          </>
        )}

        {activeView === 'admin' && canViewAdmin && (
          <div style={{ marginTop: 32 }}>
            <AdminConsole
              adminActivity={adminActivity}
              selectedDealId={selectedDealId}
              createDealOnChain={createDealOnChain}
              fundDealOnChain={fundDealOnChain}
              cancelDealOnChain={cancelDealOnChain}
              raiseDisputeOnChain={raiseDisputeOnChain}
              resolveDisputeOnChain={resolveDisputeOnChain}
              onCreateNotification={handleCreateNotification}
              readOnly={readOnly}
              user={user}
            />
          </div>
        )}

        {activeView === 'dashboard' && participantRole && (
          <div style={{ marginTop: 32 }}>
            <RoleActionsPanel
              role={user?.role}
              selectedDealId={selectedDealId}
              onFundDeal={fundDealOnChain}
              onCancelDeal={cancelDealOnChain}
              onRaiseDispute={raiseDisputeOnChain}
              onResolveDispute={resolveDisputeOnChain}
              readOnly={readOnly}
            />
          </div>
        )}

      </div>
    </div>
  )
}
