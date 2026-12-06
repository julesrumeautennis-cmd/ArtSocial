import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react'
import SculptureReconstruction from '../core/SculptureReconstruction'
import { uploadAsset } from '../core/api'
import { validatePlacement } from '../core/layout'
import type { Artwork, Exhibition, Medium } from '../core/types'
import { acceptsImage, loadImage, mediaAccept, mediaNames, messageFrom, validDimension, type SaveChanges } from './shared'

type DimensionInput = [string, string, (value: string) => void]

type Props = {
  work: Artwork
  exhibition: Exhibition
  media: Medium[]
  save: SaveChanges
  onSelect: (id: string) => void
  onDone: () => void
  onBusy: (busy: boolean) => void
  fromStorage: boolean
}

export default function ArtworkReview({ work, exhibition, media, save, onSelect, onDone, onBusy, fromStorage }: Props) {
  const [width, setWidth] = useState(work.width > 0 ? String(work.width) : '')
  const [height, setHeight] = useState(work.height > 0 ? String(work.height) : '')
  const [depth, setDepth] = useState(work.depth ? String(work.depth) : '')
  const dimensions: DimensionInput[] = [['Width (cm)', width, setWidth], ['Height (cm)', height, setHeight], ['Depth (cm)', depth, setDepth]]
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const index = exhibition.artworks.findIndex(item => item.id === work.id)
  const choices = [...new Set([...media, work.medium])]
  const existing = exhibition.placements.find(p => p.artworkId === work.id)
  function patch(changes: Partial<Artwork>) {
    save(current => ({ ...current, artworks: current.artworks.map(a => a.id === work.id ? { ...a, ...changes } : a) }))
  }
  function commitScale(values: string[], requireBoth = false) {
    const [w, h, d] = values
    const size = { width: Number(w), height: Number(h), depth: d.trim() ? Number(d) : undefined }
    if ((requireBoth || existing) && (!w || !h)) {
      setError('Enter the measured width and height in centimetres.')
      return false
    }
    if (values.some(value => value !== '' && !validDimension(Number(value)))) {
      setError('Enter dimensions greater than zero and up to 20,000 cm.')
      return false
    }
    if (existing) {
      const updated = exhibition.artworks.map(a => a.id === work.id ? { ...a, ...size } : a)
      const issue = validatePlacement(existing, updated, exhibition.placements.filter(p => p.id !== existing.id))
      if (issue) { setError(issue + ' You can return this work to storage to change its size.'); return false }
    }
    if (size.width !== work.width || size.height !== work.height || size.depth !== work.depth) patch(size)
    setError('')
    return true
  }
  function step(next: () => void) {
    if (!work.title.trim()) { setError('Give this work a title.'); return }
    if (commitScale([width, height, depth], true)) next()
  }
  async function attach(files: File[], kind: 'image' | 'views' | 'model') {
    if (!files.length || busy) return
    const model = kind === 'model'
    if (kind === 'views' && (work.views?.length || 0) + files.length > 24) { setError('Choose up to 24 additional views per sculpture.'); return }
    setBusy('Uploading ' + kind + '…')
    onBusy(true)
    setError('')
    try {
      for (const file of files) {
        if (model ? !file.name.toLowerCase().endsWith('.glb') : !acceptsImage(file)) throw new Error('Choose ' + (model ? 'a GLB model.' : 'a JPEG, PNG or WebP image.'))
        if (!model) {
          const preview = URL.createObjectURL(file)
          try { await loadImage(preview) } finally { URL.revokeObjectURL(preview) }
        }
        const url = await uploadAsset(file)
        save(current => ({
          ...current,
          cover: kind === 'image' && current.cover === work.image ? url : current.cover,
          artworks: current.artworks.map(a => a.id !== work.id ? a : kind === 'views'
            ? { ...a, views: [...(a.views || []), url] }
            : { ...a, [kind]: url }),
        }))
      }
    } catch (e) { setError(messageFrom(e)) }
    finally { setBusy(''); onBusy(false) }
  }
  return <div className="as-review">
    <figure className="as-plate">
      <div><img src={work.image} alt={work.title || 'Artwork under review'} /></div>
      <figcaption><span>Artwork {String(index + 1).padStart(2, '0')} / {String(exhibition.artworks.length).padStart(2, '0')}</span><span>{mediaNames[work.medium]}</span></figcaption>
      <label className="as-upload-small"><Plus size={14} /> Replace image<input type="file" disabled={!!busy} accept={mediaAccept} onChange={e => { void attach(Array.from(e.target.files || []), 'image'); e.target.value = '' }} /></label>
    </figure>
    <form className="as-review-form" onSubmit={e => { e.preventDefault(); step(() => !fromStorage && index + 1 < exhibition.artworks.length ? onSelect(exhibition.artworks[index + 1].id) : onDone()) }}>
      <h1>Artwork details</h1>
      <div className="as-review-fields"><fieldset disabled={!!busy}>
        <label>Title<input maxLength={200} required value={work.title} onChange={e => patch({ title: e.target.value })} /></label>
        <div className="as-pair">
          <label>Medium<select aria-label="Medium" value={work.medium} onChange={e => {
            const medium = e.target.value as Medium
            if (existing?.surface === 'floor' && medium !== 'sculpture') { setError('Return this sculpture to storage before changing its medium.'); return }
            patch({ medium, mount: medium === 'sculpture' ? work.mount || 'floor' : 'wall' })
          }}>{choices.map(m => <option key={m} value={m}>{mediaNames[m]}</option>)}</select></label>
          <label>Display<select aria-label="Display" value={work.mount || (work.medium === 'sculpture' ? 'floor' : 'wall')} onChange={e => {
            if (existing && (existing.surface === 'floor' ? 'floor' : 'wall') !== e.target.value) { setError('Return this work to storage before changing its display.'); return }
            patch({ mount: e.target.value as 'wall' | 'floor' })
          }}><option value="wall">On a wall</option>{work.medium === 'sculpture' && <option value="floor">On the floor</option>}</select></label>
        </div>
        <p className="as-note">Enter the measured width and height of the work.</p>
        <div className="as-measures">{dimensions.map(([label, value, update], i) =>
          <label key={label}>{label}<input type="number" step="any" min="0" max={20000} required={i < 2} placeholder={i === 2 ? 'Optional' : undefined} value={value} onChange={e => {
            update(e.target.value)
            commitScale(dimensions.map(([, saved], n) => n === i ? e.target.value : saved))
          }} /></label>
        )}</div>
        <label>Technique / texture<input maxLength={400} value={work.texture} placeholder="e.g. Oil on linen" onChange={e => patch({ texture: e.target.value })} /></label>
        <label>Description<textarea maxLength={6000} rows={2} value={work.description} onChange={e => patch({ description: e.target.value })} /></label>
        <label>Studio notes <small>Optional</small><textarea maxLength={6000} rows={2} value={work.notes || ''} onChange={e => patch({ notes: e.target.value })} /></label>
        {work.medium === 'sculpture' && <div className="as-attachments">
          <span>Sculpture assets <small>Optional</small></span>
          <p className="as-note">Use a front view on a plain or transparent background. Add a side view first to refine the estimated volume, or upload a GLB for faithful geometry.</p>
          <div className="as-row">
            <label className="as-upload-small"><Plus size={14} /> Add views<input type="file" multiple accept={mediaAccept} onChange={e => { void attach(Array.from(e.target.files || []), 'views'); e.target.value = '' }} /></label>
            <label className="as-upload-small"><Plus size={14} /> {work.model ? 'Replace GLB' : 'Add GLB'}<input type="file" accept=".glb" onChange={e => { void attach(Array.from(e.target.files || []), 'model'); e.target.value = '' }} /></label>
          </div>
          {work.model && <div className="as-row"><Check size={14} /> GLB attached<button type="button" className="as-icon" aria-label="Remove GLB" onClick={() => patch({ model: undefined })}><X size={14} /></button></div>}
          <div className="as-row">{work.views?.map((url, i) => <button className="as-view-thumb" type="button" key={i} aria-label={'Remove view ' + (i + 1)} onClick={() => patch({ views: work.views!.filter((_, n) => n !== i) })}><img src={url} alt="" /><X size={12} /></button>)}</div>
        </div>}
        {existing && <button className="as-link" type="button" onClick={() => { save(current => ({ ...current, placements: current.placements.filter(p => p.artworkId !== work.id) })); setError('') }}>Return work to storage</button>}
      </fieldset>
      {work.medium === 'sculpture' && <div hidden={!!busy && busy !== 'Reconstructing sculpture…'}>
        <SculptureReconstruction artwork={work} onModel={url => patch({ model: url })} onBusy={value => {
          onBusy(value)
          setBusy(value ? 'Reconstructing sculpture…' : '')
        }} />
      </div>}
      </div>
      {busy && <p role="status">{busy}</p>}
      {error && <p className="as-error" role="alert">{error}</p>}
      <div className="as-actions">
        {!fromStorage && index > 0 && <button type="button" className="as-quiet" disabled={!!busy} onClick={() => onSelect(exhibition.artworks[index - 1].id)}><ArrowLeft size={15} /> Previous</button>}
        <button className="as-primary" disabled={!!busy}>{fromStorage ? 'Return to storage' : index + 1 < exhibition.artworks.length ? 'Next artwork' : 'Prepare artworks'}<ArrowRight size={16} /></button>
      </div>
    </form>
  </div>
}
