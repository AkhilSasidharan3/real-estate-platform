import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ethers } from 'ethers'
import abiJson from '../contracts/RealEstateEscrow.json'

const defaultAddress = import.meta.env.VITE_CONTRACT_ADDRESS?.trim() || ''
const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [provider, setProvider] = useState(null)
  const [providerInfo, setProviderInfo] = useState('')
  const [account, setAccount] = useState(null)
  const [readOnly, setReadOnly] = useState(false)
  const [contractAddress, setContractAddress] = useState(defaultAddress)
  const [contract, setContract] = useState(null)
  const [error, setError] = useState(null)
  const [loadingContract, setLoadingContract] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function initProvider() {
      try {
        if (typeof window !== 'undefined' && window.ethereum) {
          const browserProvider = new ethers.BrowserProvider(window.ethereum)
          if (cancelled) return
          setProvider(browserProvider)
          setReadOnly(false)
          try {
            const network = await browserProvider.getNetwork()
            if (!cancelled) {
              setProviderInfo(`Browser wallet (chain ${network.chainId})`)
            }
          } catch (networkErr) {
            if (!cancelled) {
              setProviderInfo('Browser wallet')
              console.warn('Failed to read browser network', networkErr)
            }
          }
        } else if (import.meta.env.VITE_RPC_URL) {
          const rpcProvider = new ethers.JsonRpcProvider(import.meta.env.VITE_RPC_URL)
          if (cancelled) return
          setProvider(rpcProvider)
          setReadOnly(true)
          setAccount('read-only')
          try {
            const network = await rpcProvider.getNetwork()
            if (!cancelled) {
              setProviderInfo(`${import.meta.env.VITE_RPC_URL} (chain ${network.chainId})`)
            }
          } catch (networkErr) {
            if (!cancelled) {
              setProviderInfo(import.meta.env.VITE_RPC_URL)
              console.warn('Failed to read RPC network', networkErr)
            }
          }
        } else {
          setError('Connect a wallet or configure VITE_RPC_URL for read-only mode.')
          setProviderInfo('No provider available')
        }
      } catch (err) {
        console.error('Provider init failed', err)
        if (!cancelled) setError(err?.message ?? 'Failed to initialise provider.')
      }
    }

    initProvider()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!provider || readOnly) return
    let cancelled = false
    async function detectExistingAccount() {
      try {
        const accounts = await provider.send?.('eth_accounts', [])
        if (!cancelled && accounts?.length) {
          setAccount(accounts[0])
        }
      } catch (err) {
        console.warn('Failed to detect existing wallet session', err)
      }
    }
    detectExistingAccount()
    return () => {
      cancelled = true
    }
  }, [provider, readOnly])

  const connectWallet = useCallback(async () => {
    if (!provider || readOnly) return null
    try {
      setError(null)
      const accounts = await provider.send('eth_requestAccounts', [])
      if (!accounts?.length) {
        throw new Error('No accounts authorised by wallet.')
      }
      setAccount(accounts[0])
      return accounts[0]
    } catch (err) {
      const message = err?.message || 'Wallet connection failed.'
      setError(message)
      throw err
    }
  }, [provider, readOnly])

  const resetContractError = useCallback(() => setError(null), [])

  useEffect(() => {
    let cancelled = false

    async function prepareContract() {
      if (!provider || !contractAddress || !ethers.isAddress(contractAddress)) {
        setContract(null)
        return
      }

      setLoadingContract(true)
      try {
        const code = await provider.getCode(contractAddress)
        if (cancelled) return
        if (!code || code === '0x') {
          setContract(null)
          setError(`No contract deployed at ${contractAddress}.`)
          return
        }

        let signerOrProvider = provider
        if (!readOnly && account) {
          try {
            signerOrProvider = await provider.getSigner()
          } catch (signerErr) {
            console.warn('Unable to fetch signer', signerErr)
            setError(signerErr?.message ?? 'Unable to access wallet signer.')
            return
          }
        }

        const instance = new ethers.Contract(contractAddress, abiJson.abi, signerOrProvider)
        if (!cancelled) {
          setContract(instance)
          resetContractError()
        }
      } catch (err) {
        if (!cancelled) {
          setContract(null)
          setError(err?.message ?? 'Failed to prepare contract.')
        }
      } finally {
        if (!cancelled) {
          setLoadingContract(false)
        }
      }
    }

    prepareContract()
    return () => {
      cancelled = true
    }
  }, [provider, contractAddress, readOnly, account, resetContractError])

  const value = useMemo(() => ({
    provider,
    providerInfo,
    account,
    readOnly,
    contract,
    contractAddress,
    setContractAddress,
    connectWallet,
    error,
    setError,
    loadingContract
  }), [provider, providerInfo, account, readOnly, contract, contractAddress, connectWallet, error, loadingContract])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useAppContext must be used within AppProvider')
  }
  return ctx
}
