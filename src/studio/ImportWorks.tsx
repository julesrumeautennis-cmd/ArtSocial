import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, Upload } from 'lucide-react'
import { fitImageSize } from '../core/artwork-size'
import { uploadAsset } from '../core/api'
import type { Artwork, Medium } from '../core/types'
import { acceptsImage, itemId, loadImage, mediaAccept, mediaNames, messageFrom, type SaveChanges } from './shared'

type Props = { artworks: Artwork[]; media: Medium[]; save: SaveChanges; onBusy: (busy: boolean) => void; onReview: (id: string) => void; onStorage: () => void }

export function ImportWorks({ artworks, media, save, onBusy, onReview, onStorage }: Props) {
  const [medium, setMedium] = useState<Medium>(media[0] || 'painting')
  const [progress, setProgress] = useState<{ done: number; total: number; file: string } | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)
  const firstAdded = useRef('')
  const lock = useRef(false)
  const chooser = useRef<HTMLInputElement>(null)
  const returnToChooser = useRef(false)
  useEffect(() => {
    if (progress || !returnToChooser.current) return
    returnToChooser.current = false
    if (document.activeElement === document.body) chooser.current?.focus()
  }, [progress])
  async function add(files: File[]) {
    if (!files.length || lock.current) return
    if (artworks.length + files.length > 100) { setErrors(['An exhibition can contain up to 100 artworks. Choose fewer files.']); return }
    lock.current = true; onBusy(true); setErrors([])
    try {
      for (const [i, file] of files.entries()) {
        setProgress({ done: i, total: files.length, file: file.name })
        try {
          if (!acceptsImage(file)) throw new Error('Choose a JPEG, PNG or WebP image.')
          const preview = URL.createObjectURL(file)
          const image = await loadImage(preview).finally(() => URL.revokeObjectURL(preview))
          // The browser's intrinsic dimensions include the image's orientation.
          const size = medium === 'sculpture'
            ? { width: 0, height: 0 }
            : { ...fitImageSize(image.naturalWidth, image.naturalHeight), imageAspect: image.naturalWidth / image.naturalHeight }
          const url = await uploadAsset(file)
          const id = itemId()
          const work: Artwork = {
            id, image: url, title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 200) || 'Untitled',
            medium, ...size, texture: '', description: '',
            mount: medium === 'sculpture' ? 'floor' : 'wall',
          }
          save(current => ({ ...current, artworks: [...current.artworks, work], cover: current.cover || url }))
          if (!firstAdded.current) firstAdded.current = id
        } catch (reason) { setErrors(old => [...old, file.name + ' — ' + messageFrom(reason)]) }
      }
    } finally { lock.current = false; onBusy(false); setProgress(null) }
  }
  return <div className="as-step-columns"><div><h1>Bring in your work.</h1>
    <p className="as-lede">Choose one image per artwork. You can add several at a time.</p></div><div className="as-step-action">
    {media.length > 1 && <label className="as-medium-input">Import as<select aria-label="Import as" value={medium} disabled={!!progress} onChange={e => setMedium(e.target.value as Medium)}>{media.map(m => <option key={m} value={m}>{mediaNames[m]}</option>)}</select></label>}
    <label className={'as-drop' + (dragging ? ' is-over' : '')} onDragOver={e => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); void add(Array.from(e.dataTransfer.files)) }}>
      <span className="as-drop-icon"><Upload size={21} /></span><strong>{progress ? 'Importing artworks…' : 'Choose images or drop them here'}</strong><small>JPEG, PNG or WebP · Multiple files</small>
      <input type="file" ref={chooser} autoFocus aria-label="Import artwork images" multiple accept={mediaAccept} disabled={!!progress} onChange={e => {
        const files = Array.from(e.target.files || [])
        returnToChooser.current = files.length > 0 && artworks.length + files.length <= 100 && document.activeElement === e.currentTarget
        void add(files)
        e.target.value = ''
      }} />
    </label>
    {progress && <div role="status" className="as-progress"><progress aria-label="Artwork upload progress" max={progress.total} value={progress.done} /><span>{progress.done} / {progress.total} processed · {progress.file}</span></div>}
    {errors.length > 0 && <ul className="as-error" role="alert">{errors.map((e,i) => <li key={i}>{e}</li>)}</ul>}
    {!!artworks.length && <div className="as-imported"><span role="status"><Check size={14} /> {artworks.length} {artworks.length === 1 ? 'artwork' : 'artworks'} in your draft</span><div>{artworks.slice(-10).map(a => <img key={a.id} src={a.image} alt={a.title} />)}</div></div>}
    <div className="as-row"><button className="as-primary" disabled={!!progress || !artworks.length} onClick={() => onReview(firstAdded.current || artworks[0].id)}>Review artworks<ArrowRight size={16} /></button>
      {!!artworks.length && <button className="as-link" disabled={!!progress} onClick={onStorage}>View storage</button>}</div>
  </div></div>
}

export function PrepareWorks({ artworks, onReady, onBack }: { artworks: Artwork[]; onReady: () => void; onBack: () => void }) {
  const [complete, setComplete] = useState(0)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  const [assets] = useState(() => artworks.flatMap(a => [a.image, ...(a.views || [])].map(image => ({ image, title: a.title }))))
  useEffect(() => {
    let stopped = false
    async function prepare() {
      setComplete(0); setError('')
      for (const [i, asset] of assets.entries()) {
        try { await loadImage(asset.image) }
        catch { if (!stopped) setError('Could not load “' + asset.title + '”. Check your connection and try again.'); return }
        if (stopped) return
        setComplete(i + 1)
      }
    }
    void prepare()
    return () => { stopped = true }
  }, [assets, attempt])
  const ready = assets.length === complete && !error
  return <div className="as-step-columns"><h1 ref={heading} tabIndex={-1}>{ready ? 'Ready for storage.' : 'Preparing your works.'}</h1><div className="as-step-action">
    <div className="as-progress" role="status"><progress aria-label="Artwork preparation progress" value={complete} max={assets.length || 1} /><span>{complete} of {assets.length} images ready</span></div>
    {error && <p className="as-error" role="alert">{error}</p>}
    <div className="as-row">{error && <><button className="as-quiet" onClick={onBack}>Return to review</button><button className="as-quiet" onClick={() => setAttempt(n => n + 1)}>Retry</button></>}
    <button className="as-primary" disabled={!ready} onClick={onReady}>Open storage<ArrowRight size={16} /></button></div>
  </div></div>
}
