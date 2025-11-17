#!/usr/bin/env node
import 'dotenv/config'
import { initDb, db } from '../src/db.js'
import { createUser, verifyCredentials, signToken, sanitizeUser } from '../src/auth.js'

function parseArgs(argv) {
  const args = {}
  let i = 0
  while (i < argv.length) {
    const arg = argv[i]
    if (arg.startsWith('--')) {
      const [key, value] = arg.replace(/^--/, '').split('=')
      if (value !== undefined) {
        args[key] = value
        i += 1
      } else {
        args[key] = argv[i + 1]
        i += 2
      }
    } else {
      if (!args._) args._ = []
      args._.push(arg)
      i += 1
    }
  }
  args._ = args._ || []
  return args
}

function printUsage() {
  console.log(`Usage:
  npm run user -- create --email user@example.com --password secret --role buyer
  npm run user -- token --email user@example.com --password secret
`)
}

async function ensureDb() {
  await initDb()
  if (!db.connected) {
    throw new Error('Database not connected. Check MONGODB_URI and ensure Mongo is running.')
  }
}

async function handleCreate(args) {
  const { email, password, role = 'buyer', wallet } = args
  if (!email || !password) {
    throw new Error('email and password are required for create command')
  }
  const user = await createUser({ email, password, role, walletAddress: wallet })
  console.log('Created user:', sanitizeUser(user))
}

async function handleToken(args) {
  const { email, password } = args
  if (!email || !password) {
    throw new Error('email and password are required for token command')
  }
  const user = await verifyCredentials({ email, password })
  if (!user) {
    throw new Error('Invalid credentials')
  }
  const token = signToken(user)
  console.log('User:', sanitizeUser(user))
  console.log('Token:', token)
}

async function main() {
  const argv = process.argv.slice(2)
  if (!argv.length) {
    printUsage()
    process.exit(1)
  }
  const args = parseArgs(argv)
  const [command] = args._
  if (!command) {
    printUsage()
    process.exit(1)
  }

  try {
    await ensureDb()
    if (command === 'create') {
      await handleCreate(args)
    } else if (command === 'token') {
      await handleToken(args)
    } else {
      console.error(`Unknown command: ${command}`)
      printUsage()
      process.exit(1)
    }
  } catch (err) {
    console.error('Error:', err.message)
    process.exit(1)
  } finally {
    await db?.connection?.close?.().catch(() => {})
  }
}

main()
