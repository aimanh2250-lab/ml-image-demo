import { useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import './App.css'

// Where the Python backend lives. In production, set VITE_API_BASE (in Vercel)
// to the deployed backend URL; locally it falls back to the dev server.
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

type Detection = {
  label: string
  confidence: number
  x: number
  y: number
  w: number
  h: number
}

// A colour per detected class, so vehicle types are easy to tell apart.
const CLASS_COLORS: Record<string, string> = {
  car: '#06b6d4',
  truck: '#f59e0b',
  bus: '#a855f7',
  motorcycle: '#22c55e',
  bicycle: '#ec4899',
}
const colorFor = (label: string): string => CLASS_COLORS[label] ?? '#06b6d4'

function App() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [detections, setDetections] = useState<Detection[] | null>(null)
  const [modelName, setModelName] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [demoNote, setDemoNote] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

  // Swap in a new image, cleaning up the old preview URL.
  function useImage(nextFile: File) {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(nextFile)
    setPreviewUrl(URL.createObjectURL(nextFile))
    setDetections(null)
    setError(null)
    setDemoNote(null)
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (selected) useImage(selected)
  }

  // Load a bundled sample: prefer a real photo (sample.jpg), fall back to svg.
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

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragActive(true)
  }
  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragActive(false)
  }
  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragActive(false)
    const dropped = e.dataTransfer.files?.[0]
    if (!dropped) return
    if (!dropped.type.startsWith('image/')) {
      setError('That file is not an image.')
      return
    }
    useImage(dropped)
  }

  async function handleDetect() {
    if (!file) return
    setLoading(true)
    setError(null)
    setDemoNote(null)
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
      setModelName(data.model ?? null)
    } catch (err) {
      // No backend reachable (e.g. the hosted demo has no server). Fall back to a
      // cached result for the bundled sample so the live demo still shows boxes.
      if (err instanceof TypeError) {
        if (file.name === 'sample.jpg') {
          try {
            const cached: Detection[] = await fetch('/sample-detections.json').then((r) => r.json())
            setDetections(cached)
            setModelName('yolov8m.pt (cached)')
            setDemoNote(
              "Cached result — the detection backend isn't hosted in this live demo. " +
                'Run it locally (see the repo) to detect your own images.'
            )
          } catch {
            setError(`Couldn't reach the backend at ${API_BASE}.`)
          }
        } else {
          setDemoNote(
            "The detection backend isn't hosted in this live demo, so custom uploads " +
              'can’t run here. Hit “Try a sample” for a cached detection, or ' +
              'run the backend locally (see the repo README).'
          )
        }
      } else {
        setError((err as Error).message)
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
      </div>

      {error && <p className="error">{error}</p>}
      {demoNote && <p className="notice">{demoNote}</p>}

      <div
        className={`dropzone ${dragActive ? 'drag' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {previewUrl ? (
          <div className="stage">
            <img src={previewUrl} alt="uploaded" className="preview" />
            {detections?.map((det, i) => (
              <div
                key={i}
                className="box"
                style={{
                  left: `${det.x * 100}%`,
                  top: `${det.y * 100}%`,
                  width: `${det.w * 100}%`,
                  height: `${det.h * 100}%`,
                  borderColor: colorFor(det.label),
                }}
              >
                <span className="box-label">
                  <span className="dot" style={{ background: colorFor(det.label) }} />
                  {det.label} {Math.round(det.confidence * 100)}%
                </span>
              </div>
            ))}
            {loading && (
              <div className="spinner-overlay">
                <div className="spinner" />
              </div>
            )}
          </div>
        ) : (
          <div className="empty">
            <svg className="empty-icon" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <circle cx="8.5" cy="9" r="1.5" />
              <path d="M4 16l4-4 3 3 4-5 5 6" />
            </svg>
            <p>Drag an image here, or use the buttons above.</p>
          </div>
        )}
      </div>

      {detections && !loading && (
        <p className="result-note">
          Found {detections.length} object{detections.length === 1 ? '' : 's'}
          {modelName ? ` with ${modelName}` : ''}.
        </p>
      )}
    </div>
  )
}

export default App
