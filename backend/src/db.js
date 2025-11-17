import mongoose from 'mongoose'

export const db = { connected: false, models: null }

export async function initDb(uri = process.env.MONGODB_URI) {
  if (!uri) return db
  try {
    await mongoose.connect(uri, { dbName: process.env.MONGODB_DB || undefined })

    const DealSchema = new mongoose.Schema({
      id: { type: String, index: true, unique: true },
      propertyAddress: String,
      city: String,
      buyer: String,
      seller: String,
      priceEth: String,
      status: String
    }, { timestamps: true })

    const DocumentSchema = new mongoose.Schema({
      dealId: { type: String, index: true },
      name: String,
      url: String,
      size: Number,
      mimeType: String,
      storage: { type: String, enum: ['disk', 's3'], default: 'disk' },
      uploadedBy: String,
      uploadedAt: { type: Date, default: Date.now }
    })

    const ReviewSchema = new mongoose.Schema({
      dealId: { type: String, index: true },
      reviewer: String,
      rating: Number,
      comment: String,
      createdAt: { type: Date, default: Date.now }
    })

    const NotificationSchema = new mongoose.Schema({
      dealId: { type: String, index: true },
      type: String,
      message: String,
      createdAt: { type: Date, default: Date.now }
    })

    const AdminActivitySchema = new mongoose.Schema({
      message: String,
      timestamp: { type: Date, default: Date.now }
    })

    const UserSchema = new mongoose.Schema({
      email: { type: String, unique: true, index: true, lowercase: true, trim: true },
      passwordHash: { type: String, required: true },
      role: { type: String, enum: ['admin', 'platform', 'buyer', 'seller', 'arbitrator'], default: 'buyer' },
      walletAddress: { type: String, lowercase: true, index: true, sparse: true },
      createdAt: { type: Date, default: Date.now }
    })

    const models = {
      Deal: mongoose.models.Deal || mongoose.model('Deal', DealSchema),
      Document: mongoose.models.Document || mongoose.model('Document', DocumentSchema),
      Review: mongoose.models.Review || mongoose.model('Review', ReviewSchema),
      Notification: mongoose.models.Notification || mongoose.model('Notification', NotificationSchema),
      AdminActivity: mongoose.models.AdminActivity || mongoose.model('AdminActivity', AdminActivitySchema),
      User: mongoose.models.User || mongoose.model('User', UserSchema)
    }

    db.connected = true
    db.models = models
    return db
  } catch (err) {
    console.error('Mongo connection failed:', err.message)
    return db
  }
}
