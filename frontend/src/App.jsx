import { useState } from 'react'
import './App.css'

// Where the Python backend lives. In M0 it returns FAKE boxes for any image.
const API_BASE = 'http://localhost:8000'

function App() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [detections, setDetections] = useState(null)
  const [isMock, setIsMock] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Swap in a new image to work with, cleaning up the old preview URL.
  function useImage(nextFile) {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(nextFile)
    setPreviewUrl(URL.createObjectURL(nextFile))
    setDetections(null)
    setError(null)
  }

  function handleFileChange(e) {
    const selected = e.target.files?.[0]
    if (selected) useImage(selected)
  }

  // Load a bundled sample image so the demo works with one click. Prefer a real
  // photo (sample.jpg) if present; fall back to the built-in sample.svg.
  async function handleSample() {
    for (const src of ['/sample.jpg', '/sample.svg']) {
      try {
        const res = await fetch(src)
        if (!res.ok) continue
        const blob = await res.blob()
        useImage(new File([blob], src.slice(1), { type: blob.type || 'image/*' }))
        return
      } catch {
        // try the next candidate
      }
    }
    setError('Could not load the sample image.')
  }

  async function handleDetect() {
    if (!file) return
    setLoading(true)
    setError(null)
    setDetections(null)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch(`${API_BASE}/detect`, { method: 'POST', body: form })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Server error (${res.status})`)
      }
      const data = await res.json()
      setDetections(data.detections ?? [])
      setIsMock(Boolean(data.mock))
    } catch (err) {
      // fetch() throws a TypeError when it can't reach the server at all.
      if (err instanceof TypeError) {
        setError(`Couldn't reach the backend at ${API_BASE}. Is it running?`)
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <header>
        <h1>ML Image Demo</h1>
        <p className="subtitle">
          Upload an image &rarr; the model finds vehicles &rarr; boxes are drawn on top.
        </p>
      </header>

      <div className="controls">
        <label className="btn btn-secondary">
          {file ? 'Choose another image' : 'Choose an image'}
          <input type="file" accept="image/*" onChange={handleFileChange} hidden />
        </label>
        <button type="button" className="btn btn-secondary" onClick={handleSample}>
          Try a sample
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleDetect}
          disabled={!file || loading}
        >
          {loading ? 'Detecting…' : 'Detect'}
        </button>
        {isMock && detections && <span className="badge">MOCK boxes (M0)</span>}
      </div>

      {error && <p className="error">{error}</p>}

      {previewUrl ? (
        <div className="stage">
          <img src={previewUrl} alt="uploaded" className="preview" />
          {detections?.map((d, i) => (
            <div
              key={i}
              className="box"
              style={{
                left: `${d.x * 100}%`,
                top: `${d.y * 100}%`,
                width: `${d.w * 100}%`,
                height: `${d.h * 100}%`,
              }}
            >
              <span className="box-label">
                {d.label} {Math.round(d.confidence * 100)}%
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">Pick an image (or hit “Try a sample”) to get started.</div>
      )}

      {detections && (
        <p className="result-note">
          Found {detections.length} object{detections.length === 1 ? '' : 's'}.
          {isMock && ' These boxes are faked by the backend — the real model comes in M1.'}
        </p>
      )}
    </div>
  )
}

export default App
