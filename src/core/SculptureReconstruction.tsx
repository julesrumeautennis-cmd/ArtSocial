import { useEffect, useRef, useState } from 'react'
import type { Artwork } from './types'

interface State { id: string; state: string; progress?: number; model?: string; error?: string }
async function result(res: Response): Promise<State> {
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Reconstruction is unavailable.')
  return data
}
export default function SculptureReconstruction({ artwork, onModel, onBusy }: { artwork: Artwork; onModel: (url: string) => void; onBusy: (busy: boolean) => void }) {
  const [enabled, setEnabled] = useState(false)
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const stop = useRef<AbortController | null>(null)
  const callbacks = useRef({ onModel, onBusy })
  useEffect(() => { callbacks.current = { onModel, onBusy } }, [onModel, onBusy])
  useEffect(() => {
    let live = true
    fetch('/api/sculpture/capabilities').then(r => r.json()).then(c => { if (live) setEnabled(c.enabled) }).catch(() => {})
    return () => { live = false; stop.current?.abort() }
  }, [])
  async function build() {
    if (stop.current) return
    const control = new AbortController()
    const signal = control.signal
    stop.current = control
    setRunning(true); setMessage('Submitting reference images…'); callbacks.current.onBusy(true)
    try {
      let job = await result(await fetch('/api/sculpture/jobs', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources: [artwork.image, ...(artwork.views || [])].slice(0, 4) }) }))
      while (job.state === 'starting' || job.state === 'working') {
        setMessage('Reconstructing the sculpture' + (job.progress ? ' · ' + job.progress + '%' : '…'))
        await new Promise(resolve => setTimeout(resolve, 4000))
        if (signal.aborted) return
        job = await result(await fetch('/api/sculpture/jobs/' + job.id, { signal }))
      }
      if (job.state !== 'ready' || !job.model) throw new Error(job.error || 'The reconstruction could not be completed.')
      callbacks.current.onModel(job.model)
      setMessage('Textured model attached.')
    } catch (e) { if (!signal.aborted) setMessage(e instanceof Error ? e.message : 'Reconstruction is unavailable.') }
    finally {
      stop.current = null
      if (!signal.aborted) { setRunning(false); callbacks.current.onBusy(false) }
    }
  }
  if (!enabled || artwork.model) return null
  return <div className="as-reconstruction">
    <p className="as-note">Send the front photograph and up to three additional views to Meshy for a textured 3D model.</p>
    <button type="button" className="as-quiet" disabled={running} onClick={build}>Build detailed sculpture</button>
    {message && <p role="status">{message}</p>}
  </div>
}
