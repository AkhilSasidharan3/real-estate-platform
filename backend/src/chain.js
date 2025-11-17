import 'dotenv/config'
import { ethers } from 'ethers'
import fs from 'fs'
import path from 'path'

function loadAbi() {
  const explicit = process.env.LISTENER_ABI_PATH
  const candidates = []
  if (explicit) candidates.push(explicit)
  // Try repo local path to frontend contracts
  candidates.push(path.resolve(process.cwd(), '..', 'frontend', 'src', 'contracts', 'RealEstateEscrow.json'))
  // Try smart-contracts build artifact
  candidates.push(path.resolve(process.cwd(), '..', 'smart-contracts', 'build', 'contracts', 'RealEstateEscrow.json'))

  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const json = JSON.parse(fs.readFileSync(p, 'utf8'))
        if (json.abi) return json.abi
      }
    } catch (_) {}
  }
  throw new Error('Unable to locate ABI. Set LISTENER_ABI_PATH or build/copy ABI.')
}

export function getProvider() {
  const rpc = process.env.RPC_URL || 'http://127.0.0.1:8545'
  // Prefer WebSocket if URL provided
  if (rpc.startsWith('ws')) return new ethers.WebSocketProvider(rpc)
  return new ethers.JsonRpcProvider(rpc)
}

export function getContract(provider) {
  const addr = process.env.CONTRACT_ADDRESS
  if (!addr || !ethers.isAddress(addr)) {
    throw new Error('Set CONTRACT_ADDRESS to a valid address')
  }
  const abi = loadAbi()
  return new ethers.Contract(addr, abi, provider)
}

