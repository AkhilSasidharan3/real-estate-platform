/* eslint-disable no-console */
// Copies the compiled ABI file to the frontend and writes the deployed address
// into frontend/.env (VITE_CONTRACT_ADDRESS=...). Run after truffle migrate.

const fs = require('fs')
const path = require('path')

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true })
}

function setEnvVar(filePath, key, value) {
  let content = ''
  if (fs.existsSync(filePath)) {
    content = fs.readFileSync(filePath, 'utf8')
  }
  const lines = content.split(/\r?\n/).filter(Boolean)
  const kv = `${key}=${value}`
  const idx = lines.findIndex(l => l.trim().startsWith(`${key}=`))
  if (idx >= 0) {
    lines[idx] = kv
  } else {
    lines.push(kv)
  }
  fs.writeFileSync(filePath, lines.join('\n'))
}

try {
  const root = path.resolve(__dirname, '..')
  const buildJsonPath = path.join(root, 'build', 'contracts', 'RealEstateEscrow.json')
  if (!fs.existsSync(buildJsonPath)) {
    throw new Error('Build artifact not found. Run "npm run compile" or "npm run migrate" first.')
  }

  const artifact = JSON.parse(fs.readFileSync(buildJsonPath, 'utf8'))
  const networks = artifact.networks || {}
  const networkIds = Object.keys(networks)
  if (networkIds.length === 0) {
    throw new Error('No deployed networks found in artifact. Did you run migrate?')
  }
  // Pick the latest network id (last key) or the first available
  const networkId = networkIds[networkIds.length - 1]
  const address = networks[networkId].address
  if (!address) throw new Error('Missing deployed address in artifact.')

  // Copy ABI to frontend
  const frontendContractsDir = path.resolve(root, '..', 'frontend', 'src', 'contracts')
  ensureDir(frontendContractsDir)
  const destAbiPath = path.join(frontendContractsDir, 'RealEstateEscrow.json')
  fs.copyFileSync(buildJsonPath, destAbiPath)
  console.log(`Copied ABI to ${destAbiPath}`)

  // Write .env for frontend and backend
  const frontendEnvPath = path.resolve(root, '..', 'frontend', '.env')
  setEnvVar(frontendEnvPath, 'VITE_CONTRACT_ADDRESS', address)
  console.log(`Set VITE_CONTRACT_ADDRESS in ${frontendEnvPath}`)

  const backendEnvPath = path.resolve(root, '..', 'backend', '.env')
  // best-effort: don’t overwrite other vars; just set address
  setEnvVar(backendEnvPath, 'CONTRACT_ADDRESS', address)
  console.log(`Set CONTRACT_ADDRESS in ${backendEnvPath}`)

  console.log(`Export complete. Deployed address: ${address}`)
} catch (err) {
  console.error('Export failed:', err.message)
  process.exit(1)
}

