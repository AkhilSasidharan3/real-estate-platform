import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import fs from 'fs'
import path from 'path'
import multer from 'multer'
import { fileURLToPath } from 'url'
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { initDb, db } from './db.js'
import { authenticate, requireRole, ensureDefaultAdmin, createUser, verifyCredentials, signToken, sanitizeUser, optionalAuth } from './auth.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const REQUIRE_DB = String(process.env.REQUIRE_DB || 'false').toLowerCase() === 'true'
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 10 * 1024 * 1024)
const ALLOWED_UPLOAD_MIME = String(process.env.ALLOWED_UPLOAD_MIME || 'application/pdf,image/jpeg,image/png')
  .split(',')
  .map((t) => t.trim().toLowerCase())
  .filter(Boolean)

const app = express()
app.use(cors())
app.use(express.json({ limit: '5mb' }))
app.use(morgan('dev'))

const requireUserAuth = authenticate()

function whenAuthEnabled(...middlewares) {
  return (req, res, next) => {
    if (!db.connected || !db.models?.User) {
      return next()
    }
    let index = 0
    const run = (err) => {
      if (err) return next(err)
      const mw = middlewares[index++]
      if (!mw) return next()
      return mw(req, res, run)
    }
    return run()
  }
}

const writerGuard = whenAuthEnabled(authenticate(), requireRole(['admin', 'platform', 'buyer', 'seller']))
const adminGuard = whenAuthEnabled(authenticate(), requireRole(['admin', 'platform']))

// Initialize optional Mongo
initDb().then(() => ensureDefaultAdmin().catch((err) => console.error('Admin seed failed:', err.message))).catch(()=>{})

// Storage selection
const USE_S3 = !!(process.env.S3_BUCKET && process.env.S3_REGION)
const UPLOAD_DIR = path.resolve(process.env.STORAGE_DIR || path.join(__dirname, '..', '..', 'uploads'))
if (!USE_S3) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const uploadLimits = { fileSize: MAX_UPLOAD_BYTES }

function isMimeAllowed(type) {
  if (!ALLOWED_UPLOAD_MIME.length) return true
  return ALLOWED_UPLOAD_MIME.includes((type || '').toLowerCase())
}

function uploadFileFilter(req, file, cb) {
  if (!isMimeAllowed(file.mimetype)) {
    const err = new Error(`File type ${file.mimetype} not allowed`)
    err.code = 'FILE_TYPE_NOT_ALLOWED'
    return cb(err)
  }
  cb(null, true)
}

let upload
if (USE_S3) {
  upload = multer({ storage: multer.memoryStorage(), limits: uploadLimits, fileFilter: uploadFileFilter })
} else {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
      const timestamp = Date.now()
      const safe = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_')
      cb(null, `${timestamp}-${safe}`)
    }
  })
  upload = multer({ storage, limits: uploadLimits, fileFilter: uploadFileFilter })
  app.use('/uploads', express.static(UPLOAD_DIR))
}

const s3 = USE_S3 ? new S3Client({ region: process.env.S3_REGION }) : null

function ensureUserStore(res) {
  if (!db.connected || !db.models?.User) {
    res.status(503).json({ error: 'user_store_unavailable' })
    return false
  }
  return true
}

function modelAvailable(modelName) {
  return Boolean(db.connected && db.models?.[modelName])
}

function requireModel(modelName) {
  return (req, res, next) => {
    if (!modelAvailable(modelName) && REQUIRE_DB) {
      return res.status(503).json({ error: 'database_required', detail: `${modelName} store unavailable` })
    }
    return next()
  }
}

async function cleanupLocalFile(filePath) {
  if (!filePath) return
  try {
    await fs.promises.unlink(filePath)
  } catch (_) {}
}

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    db: db.connected ? 'connected' : 'disabled',
    dbRequired: REQUIRE_DB,
    storage: USE_S3 ? 's3' : 'disk',
    auth: db.connected && db.models?.User ? 'enabled' : 'disabled',
    contract: process.env.CONTRACT_ADDRESS || null,
    maxUploadBytes: MAX_UPLOAD_BYTES
  })
})
app.get('/api/tx/status', (req, res) => res.json({ ok: true, contract: process.env.CONTRACT_ADDRESS || null }))
// Friendly root route for browsers
app.get('/', (req, res) => {
  res.type('text/plain').send('Real Estate Platform API is running. Try /api/health or /api/deals')
})

app.post('/api/auth/register', optionalAuth(), async (req, res) => {
  if (!ensureUserStore(res)) return
  const { email, password, role = 'buyer', walletAddress } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'email_and_password_required' })
  }
  try {
    const totalUsers = await db.models.User.countDocuments().exec()
    if (totalUsers > 0) {
      if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'admin_required' })
      }
    }
    const doc = await createUser({ email, password, role, walletAddress })
    const token = signToken(doc)
    res.status(201).json({ user: sanitizeUser(doc), token })
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'email_in_use' })
    }
    res.status(400).json({ error: 'registration_failed', detail: err.message })
  }
})

app.post('/api/auth/login', async (req, res) => {
  if (!ensureUserStore(res)) return
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'email_and_password_required' })
  }
  try {
    const userDoc = await verifyCredentials({ email, password })
    if (!userDoc) {
      return res.status(401).json({ error: 'invalid_credentials' })
    }
    const token = signToken(userDoc)
    res.json({ token, user: sanitizeUser(userDoc) })
  } catch (err) {
    res.status(400).json({ error: 'login_failed', detail: err.message })
  }
})

app.get('/api/auth/me', requireUserAuth, (req, res) => {
  res.json({ user: req.user })
})

app.post('/api/admin/users', adminGuard, async (req, res) => {
  if (!ensureUserStore(res)) return
  const { email, password, role = 'buyer', walletAddress } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'email_and_password_required' })
  }
  try {
    const userDoc = await createUser({ email, password, role, walletAddress })
    res.status(201).json({ user: sanitizeUser(userDoc) })
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'email_in_use' })
    }
    res.status(400).json({ error: 'user_create_failed', detail: err.message })
  }
})

// Deals
app.get('/api/deals', async (req, res) => {
  if (!modelAvailable('Deal')) {
    if (REQUIRE_DB) return res.status(503).json({ error: 'database_required', detail: 'Deal store unavailable' })
    return res.json([])
  }
  const docs = await db.models.Deal.find({}).lean().exec()
  res.json(docs)
})

app.post('/api/deals', adminGuard, async (req, res) => {
  if (!modelAvailable('Deal')) {
    return res.status(503).json({ error: 'database_required', detail: 'Deal store unavailable' })
  }
  const {
    id,
    propertyAddress = '',
    city = '',
    buyer,
    seller,
    priceEth = '',
    status = 'Pending'
  } = req.body || {}

  if (!id || !buyer || !seller) {
    return res.status(400).json({ error: 'invalid_payload', detail: 'id, buyer, and seller are required' })
  }

  try {
    const payload = {
      id: String(id),
      propertyAddress,
      city,
      buyer,
      seller,
      priceEth,
      status
    }
    const doc = await db.models.Deal.findOneAndUpdate(
      { id: String(id) },
      payload,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean().exec()
    res.status(201).json(doc)
  } catch (err) {
    res.status(500).json({ error: 'deal_persist_failed', detail: err.message })
  }
})

// Documents
app.get('/api/deals/:id/documents', async (req, res) => {
  const { id } = req.params
  if (!modelAvailable('Document')) {
    return res.status(503).json({ error: 'database_required', detail: 'Document store unavailable' })
  }
  const docs = await db.models.Document.find({ dealId: id }).sort({ uploadedAt: -1 }).lean().exec()
  res.json(docs)
})

function publicS3Url(bucket, region, key) {
  if (process.env.S3_PUBLIC_BASE) return `${process.env.S3_PUBLIC_BASE.replace(/\/$/, '')}/${key}`
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`
}

app.post('/api/deals/:id/documents', writerGuard, requireModel('Document'), upload.single('file'), async (req, res) => {
  const { id } = req.params
  if (!req.file) return res.status(400).json({ error: 'file is required' })

  const uploadedBy = req.user?.email || req.user?.walletAddress || req.body?.uploadedBy || 'user'

  let doc
  try {
    if (USE_S3) {
      const timestamp = Date.now()
      const safe = req.file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_')
      const key = `${id}/${timestamp}-${safe}`
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: req.file.buffer,
        ContentType: req.file.mimetype
      }))
      const url = publicS3Url(process.env.S3_BUCKET, process.env.S3_REGION, key)
      const payload = { dealId: id, name: req.file.originalname, url, size: req.file.size, uploadedBy, mimeType: req.file.mimetype, storage: 's3' }
      doc = await db.models.Document.create(payload)
    } else {
      const url = `/uploads/${req.file.filename}`
      const payload = { dealId: id, name: req.file.originalname, url, size: req.file.size, uploadedBy, mimeType: req.file.mimetype, storage: 'disk', path: req.file.path }
      doc = await db.models.Document.create(payload)
    }
  } catch (err) {
    console.error('Upload failed:', err)
    if (!USE_S3 && req.file?.path) {
      await cleanupLocalFile(req.file.path)
    }
    return res.status(500).json({ error: 'upload_failed' })
  }

  if (modelAvailable('AdminActivity')) {
    await db.models.AdminActivity.create({ message: `Document uploaded for deal #${id}: ${doc.name}` })
  }
  res.status(201).json(doc)
})

// Notifications
app.get('/api/deals/:id/notifications', async (req, res) => {
  const { id } = req.params
  if (!modelAvailable('Notification')) {
    return res.status(503).json({ error: 'database_required', detail: 'Notification store unavailable' })
  }
  const list = await db.models.Notification.find({ dealId: id }).sort({ createdAt: -1 }).lean().exec()
  res.json(list)
})

app.post('/api/deals/:id/notifications', adminGuard, requireModel('Notification'), async (req, res) => {
  const { id } = req.params
  const { message, type = 'info' } = req.body || {}
  if (!message) {
    return res.status(400).json({ error: 'message_required' })
  }
  try {
    const doc = await db.models.Notification.create({ dealId: String(id), type, message })
    res.status(201).json(doc)
  } catch (err) {
    res.status(500).json({ error: 'notification_create_failed', detail: err.message })
  }
})

// Reviews
app.get('/api/deals/:id/reviews', async (req, res) => {
  const { id } = req.params
  if (!modelAvailable('Review')) {
    return res.status(503).json({ error: 'database_required', detail: 'Review store unavailable' })
  }
  const list = await db.models.Review.find({ dealId: id }).sort({ createdAt: -1 }).lean().exec()
  res.json(list)
})

app.post('/api/deals/:id/reviews', writerGuard, requireModel('Review'), async (req, res) => {
  const { id } = req.params
  const { reviewer, rating, comment } = req.body || {}
  if (!comment) return res.status(400).json({ error: 'comment is required' })
  const reviewerName = reviewer || req.user?.email || req.user?.walletAddress || 'User'
  const review = await db.models.Review.create({ dealId: id, reviewer: reviewerName, rating: Number(rating) || 0, comment })
  if (modelAvailable('AdminActivity')) {
    await db.models.AdminActivity.create({ message: `New review on deal #${id} by ${review.reviewer}` })
  }
  res.status(201).json(review)
})

// Admin
app.get('/api/admin/activity', adminGuard, async (req, res) => {
  if (!modelAvailable('AdminActivity')) {
    return res.status(503).json({ error: 'database_required', detail: 'Admin activity store unavailable' })
  }
  const list = await db.models.AdminActivity.find({}).sort({ timestamp: -1 }).lean().exec()
  res.json(list)
})

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'file_too_large', limit: MAX_UPLOAD_BYTES })
    }
    return res.status(400).json({ error: 'upload_error', detail: err.message })
  }
  if (err?.code === 'FILE_TYPE_NOT_ALLOWED') {
    return res.status(400).json({ error: 'file_type_not_allowed' })
  }
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'server_error' })
})

const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`API http://localhost:${PORT} (storage=${USE_S3 ? 's3' : 'disk'})`))
