import { useRef, useState } from 'react'
import SectionCard from './SectionCard'
import { palette } from '../theme'
import { useErrorDialog } from '../state/ErrorContext'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString()
  } catch (err) {
    return iso
  }
}

export default function DocumentsPanel({ dealId, documents, onUpload, loading, readOnly }) {
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const { showError } = useErrorDialog()

  async function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (!file || !onUpload) return
    setUploading(true)
    try {
      await onUpload(dealId, file)
    } catch (err) {
      showError(err?.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return (
    <SectionCard
      title="Documents"
      actions={
        <>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            onChange={handleFileChange}
            disabled={!dealId || loading || uploading || readOnly}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={!dealId || loading || uploading || readOnly}
            style={{
              background: palette.info,
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 14px',
              cursor: loading || uploading || readOnly ? 'not-allowed' : 'pointer',
              opacity: loading || uploading || readOnly ? 0.6 : 1
            }}
          >
            {uploading ? 'Uploading.' : readOnly ? 'Read-Only' : 'Upload Document'}
          </button>
        </>
      }
    >
      {loading && <p style={{ color: palette.textSecondary }}>Loading documents.</p>}

      {!loading && !documents.length && <p style={{ color: palette.textSecondary }}>No documents uploaded yet.</p>}

      {!loading && documents.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {documents.map((doc) => (
            <div
              key={doc.id}
              style={{
                background: palette.surfaceAlt,
                padding: 14,
                borderRadius: 10,
                border: `1px solid ${palette.border}`
              }}
            >
              <div style={{ fontWeight: 600, color: palette.textPrimary }}>{doc.name}</div>
              <div style={{ fontSize: 12, color: palette.textSecondary }}>
                Uploaded by {doc.uploadedBy || 'user'} on {formatDate(doc.uploadedAt)}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}
