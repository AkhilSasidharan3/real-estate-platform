import { randomUUID } from 'crypto'

export const deals = [
  {
    id: '1',
    propertyAddress: '742 Evergreen Terrace',
    city: 'Springfield',
    buyer: '0xBuyerAddress0000000000000000000000000000001',
    seller: '0xSellerAddress0000000000000000000000000000001',
    priceEth: '150',
    status: 'Pending Inspection'
  },
  {
    id: '2',
    propertyAddress: '1600 Pennsylvania Ave NW',
    city: 'Washington',
    buyer: '0xBuyerAddress0000000000000000000000000000002',
    seller: '0xSellerAddress0000000000000000000000000000002',
    priceEth: '420',
    status: 'Funded'
  }
]

export const documentsByDeal = {
  '1': [
    { id: 'doc-1', name: 'Purchase_Agreement.pdf', uploadedAt: '2025-09-01T10:00:00Z', uploadedBy: 'buyer', url: '' },
    { id: 'doc-2', name: 'Inspection_Report.pdf', uploadedAt: '2025-09-05T16:32:00Z', uploadedBy: 'inspector', url: '' }
  ],
  '2': [
    { id: 'doc-3', name: 'Title_Search.pdf', uploadedAt: '2025-08-21T12:15:00Z', uploadedBy: 'seller', url: '' }
  ]
}

export const notificationsByDeal = {
  '1': [
    { id: 'note-1', type: 'milestone', message: 'Inspection scheduled for Sept 12th.', createdAt: '2025-09-04T09:00:00Z' },
    { id: 'note-2', type: 'reminder', message: 'Upload updated insurance documents.', createdAt: '2025-09-06T11:30:00Z' }
  ],
  '2': [
    { id: 'note-3', type: 'milestone', message: 'Financing confirmed by buyer bank.', createdAt: '2025-08-22T13:45:00Z' }
  ]
}

export const reviewsByDeal = {
  '1': [
    { id: 'rev-1', reviewer: 'Buyer', rating: 5, comment: 'Great communication and smooth process.', createdAt: '2025-09-07T14:12:00Z' }
  ],
  '2': [
    { id: 'rev-2', reviewer: 'Seller', rating: 4, comment: 'Timely payments, minor delays on docs.', createdAt: '2025-08-25T08:55:00Z' }
  ]
}

export const adminActivity = [
  { id: 'act-1', timestamp: '2025-09-06T12:00:00Z', message: 'Deal #1 flagged for missing inspection report.' },
  { id: 'act-2', timestamp: '2025-09-05T09:30:00Z', message: 'New buyer review submitted for Deal #2.' },
  { id: 'act-3', timestamp: '2025-09-04T18:45:00Z', message: 'Milestone release approved for Deal #2.' }
]

export function addDocument(dealId, { name, path, url, size, uploadedBy, mimeType, storage = 'disk' }) {
  const doc = {
    id: randomUUID(),
    name,
    path,
    url,
    size,
    mimeType,
    storage,
    uploadedBy,
    uploadedAt: new Date().toISOString()
  }
  documentsByDeal[dealId] = documentsByDeal[dealId] || []
  documentsByDeal[dealId].unshift(doc)
  return doc
}

export function addReview(dealId, { reviewer, rating, comment }) {
  const review = {
    id: randomUUID(),
    reviewer,
    rating,
    comment,
    createdAt: new Date().toISOString()
  }
  reviewsByDeal[dealId] = reviewsByDeal[dealId] || []
  reviewsByDeal[dealId].unshift(review)
  return review
}

export function addAdminActivity({ message }) {
  adminActivity.unshift({ id: randomUUID(), timestamp: new Date().toISOString(), message })
}
