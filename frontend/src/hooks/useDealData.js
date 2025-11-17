import { useCallback, useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import {
  fetchDeals,
  fetchDocuments,
  uploadDocument,
  fetchNotifications,
  fetchReviews,
  submitReview,
  fetchAdminActivity,
  saveDealMetadata,
  createNotification
} from '../lib/api'
import { useAppContext } from '../state/AppContext'

const DealStatusLabels = ['Pending', 'Funded', 'Active', 'Completed', 'Cancelled', 'Disputed']

function formatWei(value) {
  if (!value) return '0'
  try {
    return ethers.formatEther(value)
  } catch (err) {
    return value.toString()
  }
}

function normalizeEthInput(rawValue, label) {
  const value = String(rawValue ?? '').trim()
  if (!value) {
    throw new Error(`Enter ${label}.`)
  }
  const prefixed = value.startsWith('.') ? `0${value}` : value
  if (!/^\d+(\.\d+)?$/.test(prefixed)) {
    throw new Error(`Enter a valid ${label} (numbers only, e.g. 0.5).`)
  }
  return prefixed
}

export function useDealData() {
  const { contract, readOnly, account, setError } = useAppContext()
  const [deals, setDeals] = useState([])
  const [selectedDealId, setSelectedDealId] = useState('')

  const [chainDeal, setChainDeal] = useState(null)
  const [milestones, setMilestones] = useState([])
  const [remainingBalance, setRemainingBalance] = useState('0')

  const [documents, setDocuments] = useState([])
  const [notifications, setNotifications] = useState([])
  const [reviews, setReviews] = useState([])
  const [adminActivity, setAdminActivity] = useState([])

  const [loadingDeal, setLoadingDeal] = useState(false)
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [loadingNotifications, setLoadingNotifications] = useState(false)

  const loadAdminActivity = useCallback(async () => {
    const data = await fetchAdminActivity()
    setAdminActivity(data)
  }, [])

  useEffect(() => {
    fetchDeals().then(data => {
      setDeals(data)
      if (!selectedDealId && data?.length) {
        setSelectedDealId(data[0].id)
      }
    })
  }, [])

  const dealIdsKey = useMemo(() => deals.map((deal) => String(deal.id)).join('|'), [deals])

  useEffect(() => {
    if (!contract || !dealIdsKey) return
    let cancelled = false
    async function syncDealStatuses() {
      const entries = await Promise.all(
        deals.map(async (deal) => {
          try {
            const result = await contract.getDeal(deal.id)
            const statusIndex = Number(result.status ?? result[5])
            const label = DealStatusLabels[statusIndex] ?? `Status #${statusIndex}`
            return { id: String(deal.id), label }
          } catch (err) {
            return null
          }
        })
      )
      if (cancelled) return
      setDeals((prev) =>
        prev.map((deal) => {
          const entry = entries.find((item) => item && item.id === String(deal.id))
          if (entry && deal.status !== entry.label) {
            return { ...deal, status: entry.label }
          }
          return deal
        })
      )
    }
    syncDealStatuses()
    return () => {
      cancelled = true
    }
  }, [contract, dealIdsKey])

  const loadDealFromChain = useCallback(async (dealId) => {
    if (!contract || !dealId) {
      setChainDeal(null)
      setMilestones([])
      return
    }

    setLoadingDeal(true)
    try {
      const result = await contract.getDeal(dealId)
      const dealFromChain = {
        buyer: result.buyer ?? result[0],
        seller: result.seller ?? result[1],
        arbitrator: result.arbitrator ?? result[2],
        totalWei: result.totalAmount ?? result[3],
        fundedWei: result.fundedAmount ?? result[4],
        status: Number(result.status ?? result[5]),
        milestoneTotal: Number(result.milestoneTotal ?? result[6])
      }
      setChainDeal(dealFromChain)
      const statusLabel = DealStatusLabels[dealFromChain.status] ?? `Status #${dealFromChain.status}`
      setDeals((prev) =>
        prev.map((deal) => {
          if (String(deal.id) !== String(dealId)) return deal
          return { ...deal, status: statusLabel }
        })
      )

      if (dealFromChain.milestoneTotal > 0) {
        const indices = Array.from({ length: dealFromChain.milestoneTotal }, (_, i) => i)
        const milestoneData = await Promise.all(indices.map(async (index) => {
          const res = await contract.getMilestone(dealId, index)
          return {
            index,
            amount: res.amount ?? res[0],
            released: res.released ?? res[1],
            releasedAt: Number(res.releasedAt ?? res[2])
          }
        }))
        setMilestones(milestoneData)
      } else {
        setMilestones([])
      }

      try {
        const remaining = await contract.getRemainingBalance(dealId)
        setRemainingBalance(formatWei(remaining))
      } catch (err) {
        // Some networks may not support the call or method missing
        setRemainingBalance('0')
      }
    } catch (err) {
      console.warn('Failed to load deal from chain', err)
      setChainDeal(null)
      setMilestones([])
      const message = err?.reason || err?.message || 'Unable to load deal from chain.'
      if (!message?.toLowerCase().includes('deal missing')) {
        setError?.(message)
      } else {
        setError?.(null)
      }
    } finally {
      setLoadingDeal(false)
    }
  }, [contract, setError, setDeals])

  const refreshDocuments = useCallback(async (dealId) => {
    if (!dealId) return
    setLoadingDocs(true)
    try {
      const data = await fetchDocuments(dealId)
      setDocuments(data)
    } finally {
      setLoadingDocs(false)
    }
  }, [])

  const refreshNotifications = useCallback(async (dealId) => {
    if (!dealId) return
    setLoadingNotifications(true)
    try {
      const data = await fetchNotifications(dealId)
      setNotifications(data)
    } finally {
      setLoadingNotifications(false)
    }
  }, [])

  const refreshReviews = useCallback(async (dealId) => {
    if (!dealId) return
    setLoadingReviews(true)
    try {
      const data = await fetchReviews(dealId)
      setReviews(data)
    } finally {
      setLoadingReviews(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedDealId) return
    loadDealFromChain(selectedDealId)
    refreshDocuments(selectedDealId)
    refreshNotifications(selectedDealId)
    refreshReviews(selectedDealId)
  }, [selectedDealId, loadDealFromChain, refreshDocuments, refreshNotifications, refreshReviews])

  const ensureWritable = useCallback(() => {
    if (readOnly || !account) {
      throw new Error('Connect a wallet with signing permissions to perform this action.')
    }
    if (!contract) {
      throw new Error('Contract not ready.')
    }
  }, [readOnly, contract, account])

  const runContractTx = useCallback(async (fn, errorMessage = 'Transaction failed.') => {
    setError?.(null)
    try {
      const tx = await fn()
      await tx.wait?.()
      return tx
    } catch (err) {
      const message = err?.reason || err?.message || errorMessage
      setError?.(message)
      throw err
    }
  }, [setError])

  const handleUploadDocument = useCallback(async (dealId, file) => {
    if (!dealId || !file) return
    const formData = new FormData()
    formData.append('file', file)
    const uploaded = await uploadDocument(dealId, formData)
    setDocuments(prev => [uploaded, ...prev])
    return uploaded
  }, [])

  const handleSubmitReview = useCallback(async (dealId, payload) => {
    if (!dealId) return
    const enriched = await submitReview(dealId, payload)
    setReviews(prev => [enriched, ...prev])
    return enriched
  }, [])

  const handleCreateNotification = useCallback(async (dealId, payload) => {
    if (!dealId) throw new Error('Select a deal first.')
    const doc = await createNotification(dealId, payload)
    await refreshNotifications(dealId)
    return doc
  }, [refreshNotifications])

  const handleReleaseMilestone = useCallback(async (dealId) => {
    ensureWritable()
    if (!dealId) {
      throw new Error('Select a deal first.')
    }
    const tx = await runContractTx(() => contract.releaseNextMilestone(dealId), 'Failed to release milestone.')
    await loadDealFromChain(dealId)
    return tx
  }, [contract, ensureWritable, loadDealFromChain, runContractTx])

  const createDealOnChain = useCallback(async ({
    dealId,
    propertyAddress,
    city,
    buyer,
    seller,
    arbitrator,
    totalEth,
    milestoneList
  }) => {
    ensureWritable()
    const idNum = Number(dealId)
    if (!Number.isInteger(idNum) || idNum <= 0) {
      throw new Error('Enter a numeric deal ID.')
    }
    if (!ethers.isAddress(buyer) || !ethers.isAddress(seller) || !ethers.isAddress(arbitrator)) {
      throw new Error('Enter valid Ethereum addresses for buyer, seller, and arbitrator.')
    }
    const milestones = String(milestoneList || '')
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
    if (!milestones.length) {
      throw new Error('Provide comma-separated milestone amounts (ETH).')
    }
    const totalWei = ethers.parseEther(normalizeEthInput(totalEth, 'total amount in ETH'))
    const milestoneWei = milestones.map((value, index) => (
      ethers.parseEther(normalizeEthInput(value, `milestone amount #${index + 1}`))
    ))
    await runContractTx(
      () => contract.createDeal(idNum, buyer, seller, arbitrator, totalWei, milestoneWei),
      'Failed to create deal.'
    )
    setDeals((prev) => {
      const exists = prev.find((d) => String(d.id) === String(idNum))
      if (exists) return prev
      return [
        ...prev,
        {
          id: String(idNum),
          propertyAddress: propertyAddress || 'New on-chain deal',
          city: city || 'N/A',
          buyer,
          seller,
          priceEth: totalEth,
          status: 'Pending'
        }
      ]
    })
    setSelectedDealId(String(idNum))
    await loadDealFromChain(String(idNum))
    try {
      await saveDealMetadata({
        id: String(idNum),
        propertyAddress,
        city,
        buyer,
        seller,
        priceEth: totalEth,
        status: 'Pending Inspection'
      })
    } catch (err) {
      console.warn('Failed to persist deal metadata', err)
    }
    return true
  }, [contract, ensureWritable, loadDealFromChain, runContractTx, setDeals, setSelectedDealId])

  const fundDealOnChain = useCallback(async ({ dealId, amountEth }) => {
    ensureWritable()
    if (!dealId) {
      throw new Error('Select a deal to fund.')
    }
    const value = ethers.parseEther(normalizeEthInput(amountEth, 'funding amount in ETH'))
    await runContractTx(() => contract.fundDeal(dealId, { value }), 'Funding failed.')
    await loadDealFromChain(dealId)
  }, [contract, ensureWritable, loadDealFromChain, runContractTx])

  const cancelDealOnChain = useCallback(async (dealId) => {
    ensureWritable()
    if (!dealId) {
      throw new Error('Select a deal to cancel.')
    }
    await runContractTx(() => contract.cancelDeal(dealId), 'Cancel failed.')
    await loadDealFromChain(dealId)
  }, [contract, ensureWritable, loadDealFromChain, runContractTx])

  const raiseDisputeOnChain = useCallback(async (dealId) => {
    ensureWritable()
    if (!dealId) {
      throw new Error('Select a deal to dispute.')
    }
    await runContractTx(() => contract.raiseDispute(dealId), 'Dispute failed.')
    await loadDealFromChain(dealId)
  }, [contract, ensureWritable, loadDealFromChain, runContractTx])

  const resolveDisputeOnChain = useCallback(async ({ dealId, sellerAmount, buyerAmount }) => {
    ensureWritable()
    if (!dealId) {
      throw new Error('Select a deal to resolve.')
    }
    if (!sellerAmount && !buyerAmount) {
      throw new Error('Provide seller and/or buyer distribution in ETH.')
    }
    const sellerWei = sellerAmount ? ethers.parseEther(normalizeEthInput(sellerAmount, 'seller distribution in ETH')) : 0n
    const buyerWei = buyerAmount ? ethers.parseEther(normalizeEthInput(buyerAmount, 'buyer distribution in ETH')) : 0n
    await runContractTx(
      () => contract.resolveDispute(dealId, sellerWei, buyerWei),
      'Resolve dispute failed.'
    )
    await loadDealFromChain(dealId)
  }, [contract, ensureWritable, loadDealFromChain, runContractTx])

  const statusSummary = useMemo(() => {
    if (!chainDeal) return null
    return {
      statusLabel: DealStatusLabels[chainDeal.status] ?? `Status #${chainDeal.status}`,
      totalEth: formatWei(chainDeal.totalWei),
      fundedEth: formatWei(chainDeal.fundedWei),
      remainingBalance
    }
  }, [chainDeal, remainingBalance])

  const selectedDealMeta = useMemo(() => deals.find(d => String(d.id) === String(selectedDealId)) || null, [deals, selectedDealId])

  return {
    deals,
    selectedDealId,
    setSelectedDealId,
    milestones,
    statusSummary,
    loadingDeal,
    documents,
    notifications,
    reviews,
    adminActivity,
    loadingDocs,
    loadingReviews,
    loadingNotifications,
    refreshDocuments,
    refreshNotifications,
    refreshReviews,
    handleUploadDocument,
    handleSubmitReview,
    handleReleaseMilestone,
    handleCreateNotification,
    createDealOnChain,
    fundDealOnChain,
    cancelDealOnChain,
    raiseDisputeOnChain,
    resolveDisputeOnChain,
    remainingBalance,
    readOnly,
    account,
    selectedDealMeta,
    refreshAdminActivity: loadAdminActivity
  }
}
