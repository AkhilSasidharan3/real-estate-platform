import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from './db.js'

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me'
const JWT_TTL = process.env.JWT_TTL || '12h'
export const ROLES = ['admin', 'platform', 'buyer', 'seller', 'arbitrator']

function normalizeEmail(email = '') {
  return email.trim().toLowerCase()
}

export async function hashPassword(password) {
  if (!password) throw new Error('Password required')
  return bcrypt.hash(password, 10)
}

export function sanitizeUser(user) {
  if (!user) return null
  return {
    id: user._id?.toString() || user.id,
    email: user.email,
    role: user.role,
    walletAddress: user.walletAddress || null
  }
}

export function signToken(user) {
  const payload = {
    sub: user._id?.toString() || user.id,
    role: user.role,
    email: user.email
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_TTL })
}

async function findUserById(id) {
  if (!db.connected || !db.models?.User) return null
  return db.models.User.findById(id).lean().exec()
}

export function authenticate(required = true) {
  return async (req, res, next) => {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) {
      if (required) {
        return res.status(401).json({ error: 'auth_required' })
      }
      return next()
    }
    try {
      const payload = jwt.verify(token, JWT_SECRET)
      let userDoc = { _id: payload.sub, email: payload.email, role: payload.role }
      const dbUser = await findUserById(payload.sub)
      if (dbUser) {
        userDoc = dbUser
      } else if (db.connected) {
        return res.status(401).json({ error: 'user_not_found' })
      }
      req.user = sanitizeUser(userDoc)
      return next()
    } catch (err) {
      if (required) {
        return res.status(401).json({ error: 'invalid_token', detail: err.message })
      }
      return next()
    }
  }
}

export function requireRole(roles = []) {
  const allowed = Array.isArray(roles) ? roles : [roles]
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'auth_required' })
    }
    if (!allowed.length || allowed.includes('*') || allowed.includes(req.user.role)) {
      return next()
    }
    return res.status(403).json({ error: 'forbidden' })
  }
}

export async function ensureDefaultAdmin() {
  if (!db.connected || !db.models?.User) return
  const adminCount = await db.models.User.countDocuments({ role: 'admin' })
  if (adminCount > 0) return
  const email = normalizeEmail(process.env.ADMIN_EMAIL || '')
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) {
    console.warn('No admin users exist. Set ADMIN_EMAIL and ADMIN_PASSWORD to seed one automatically.')
    return
  }
  const passwordHash = await hashPassword(password)
  await db.models.User.create({
    email,
    passwordHash,
    role: 'admin',
    walletAddress: (process.env.ADMIN_WALLET || '').toLowerCase() || undefined
  })
  console.log(`Seeded admin user ${email}`)
}

export async function createUser({ email, password, role = 'buyer', walletAddress }) {
  if (!db.connected || !db.models?.User) {
    throw new Error('Database not connected. Cannot create user.')
  }
  const normalized = normalizeEmail(email)
  if (!normalized || !password) throw new Error('Email and password required.')
  if (!ROLES.includes(role)) throw new Error('Invalid role.')
  const passwordHash = await hashPassword(password)
  const doc = await db.models.User.create({
    email: normalized,
    passwordHash,
    role,
    walletAddress: walletAddress?.toLowerCase().trim() || undefined
  })
  return doc
}

export async function verifyCredentials({ email, password }) {
  if (!db.connected || !db.models?.User) {
    throw new Error('Database not connected. Cannot login.')
  }
  const normalized = normalizeEmail(email)
  const user = await db.models.User.findOne({ email: normalized }).exec()
  if (!user) return null
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) return null
  return user
}

export function optionalAuth() {
  return authenticate(false)
}
