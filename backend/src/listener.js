import 'dotenv/config'
import { getProvider, getContract } from './chain.js'
import { initDb, db } from './db.js'
let provider
let contract
const REQUIRE_DB = String(process.env.REQUIRE_DB || 'false').toLowerCase() === 'true'

async function updateDealStatus(id, updates = {}) {
  if (!db.connected || !db.models?.Deal) return
  try {
    await db.models.Deal.findOneAndUpdate({ id: String(id) }, { $set: updates }).exec()
  } catch (err) {
    console.warn('[listener] failed to update deal status', id, err.message)
  }
}

function recordActivity(message) {
  if (db.connected && db.models?.AdminActivity) {
    return db.models.AdminActivity.create({ message }).catch(() => {})
  }
  console.log('[listener]', message)
  return Promise.resolve()
}

function recordNotification(dealId, type, message) {
  if (db.connected && db.models?.Notification) {
    return db.models.Notification.create({ dealId: String(dealId), type, message }).catch(() => {})
  }
  // In-memory notifications are read-only samples; we only log activity here.
  return Promise.resolve()
}

async function start() {
  try {
    // Initialize DB if configured so events persist and appear in API process
    await initDb().catch(() => {})
    if (REQUIRE_DB && !db.connected) {
      console.error('Listener requires MongoDB. Set MONGODB_URI and ensure the database is reachable.')
      process.exit(1)
      return
    }
    provider = getProvider()
    contract = getContract(provider)
  } catch (err) {
    console.error('Listener init error:', err.message)
    process.exitCode = 1
    return
  }

  console.log('Listener connected to', provider?._getConnection?.().url || 'provider', 'contract', contract.target)

  // DealCreated(uint256 dealId, address buyer, address seller, uint256 totalAmount)
  contract.on('DealCreated', async (dealId, buyer, seller, totalAmount) => {
    const id = Number(dealId)
    const eth = (Number(totalAmount) / 1e18).toString()
    await recordActivity(`Deal #${id} created. Buyer=${buyer} Seller=${seller} Total=${eth} ETH`)
    await recordNotification(id, 'milestone', `Deal #${id} created on-chain.`)
    await updateDealStatus(id, { status: 'Pending Inspection', buyer, seller, priceEth: eth })
  })

  // DealFunded(uint256 dealId, address buyer, uint256 amount, uint256 fundedAmount)
  contract.on('DealFunded', async (dealId, buyer, amount, fundedAmount) => {
    const id = Number(dealId)
    await recordActivity(`Deal #${id} funded by ${buyer}. +${amount} wei (total ${fundedAmount} wei)`)    
    await recordNotification(id, 'milestone', `Deal #${id} received funds.`)
    await updateDealStatus(id, { status: 'Funded' })
  })

  // MilestoneReleased(uint256 dealId, uint256 milestoneIndex, uint256 amount, address releasedBy)
  contract.on('MilestoneReleased', async (dealId, milestoneIndex, amount, releasedBy) => {
    const id = Number(dealId)
    const idx = Number(milestoneIndex)
    await recordActivity(`Deal #${id} milestone #${idx} released by ${releasedBy}. Amount=${amount} wei`)
    await recordNotification(id, 'milestone', `Milestone #${idx} released.`)
  })

  contract.on('DealCancelled', async (dealId, caller, refundedAmount) => {
    const id = Number(dealId)
    await recordActivity(`Deal #${id} cancelled by ${caller}. Refund=${refundedAmount} wei`)
    await recordNotification(id, 'milestone', `Deal #${id} cancelled.`)
    await updateDealStatus(id, { status: 'Cancelled' })
  })

  contract.on('DealCompleted', async (dealId) => {
    const id = Number(dealId)
    await recordActivity(`Deal #${id} completed.`)
    await recordNotification(id, 'milestone', `Deal #${id} completed.`)
    await updateDealStatus(id, { status: 'Completed' })
  })

  contract.on('DealDisputed', async (dealId, caller) => {
    const id = Number(dealId)
    await recordActivity(`Deal #${id} disputed by ${caller}.`)
    await recordNotification(id, 'milestone', `Deal #${id} entered dispute.`)
    await updateDealStatus(id, { status: 'Disputed' })
  })

  contract.on('DisputeResolved', async (dealId, sellerAmount, buyerAmount) => {
    const id = Number(dealId)
    await recordActivity(`Deal #${id} dispute resolved. Seller=${sellerAmount} wei, Buyer=${buyerAmount} wei`)
    await recordNotification(id, 'milestone', `Deal #${id} dispute resolved.`)
    await updateDealStatus(id, { status: 'Completed' })
  })

  process.on('SIGINT', () => {
    try { contract.removeAllListeners() } catch (_) {}
    try { provider?.destroy?.() } catch (_) {}
    process.exit(0)
  })
}

start()
