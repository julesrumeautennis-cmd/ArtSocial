import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react'
import SculptureReconstruction from '../core/SculptureReconstruction'
import { fitImageSize, resizeImageSize } from '../core/artwork-size'
import { uploadAsset } from '../core/api'
import { validatePlacement } from '../core/layout'
import type { Artwork, Exhibition, Medium } from '../core/types'
import { acceptsImage, dimensionInput, loadImage, mediaAccept, mediaNames, messageFrom, validDimension, type SaveChanges } from './shared'

type SizeAxis = 'width' | 'height'
type Dimensions = Pick<Artwork, 'width' | 'height' | 'depth'>

const finishes = {
  painting: { label: 'Technique / texture', placeholder: 'e.g. Oil on linen' },
  photograph: { label: 'Print / finish', placeholder: 'e.g. Matte archival pigment print' },
  sculpture: { label: 'Material / finish', placeholder: 'e.g. Patinated bronze' },
}

function initialImageSize(work: Artwork, aspect: number) {
  if (validDimension(work.width)) return resizeImageSize(aspect, 'width', work.width)
  if (validDimension(work.height)) return resizeImageSize(aspect, 'height', work.height)
  return fitImageSize(aspect, 1)
}

type Props = {
  work: Artwork
  exhibition: Exhibition
  media: Medium[]
  save: SaveChanges
  onSelect: (id: string) => void
  onDone: () => void
  onBusy: (busy: boolean) => void
  isSingleEdit: boolean
}

export default function ArtworkReview({ work, exhibition, media, save, onSelect, onDone, onBusy, isSingleEdit }: Props) {
  const [width, setWidth] = useState(() => dimensionInput(work.width))
  const [height, setHeight] = useState(() => dimensionInput(work.height))
  const [depth, setDepth] = useState(() => dimensionInput(work.depth ?? 0))
  const [editedAxis, setEditedAxis] = useState<SizeAxis>()
  const imageWork = work.medium !== 'sculpture'
  const finish = finishes[work.medium]
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const index = exhibition.artworks.findIndex(item => item.id === work.id)
  const choices = [...new Set([...media, work.medium])]
  const existing = exhibition.placements.find(p => p.artworkId === work.id)
  function patch(changes: Partial<Artwork>) {
    save(current => ({ ...current, artworks: current.artworks.map(a => a.id === work.id ? { ...a, ...changes } : a) }))
  }
  function checkSize(size: Dimensions, requireBoth: boolean) {
    if ((requireBoth || existing) && (!size.width || !size.height)) {
      setError('Enter the measured width and height in centimetres.')
      return false
    }
    if ([size.width, size.height].some(value => value !== 0 && !validDimension(value))
        || (size.depth !== undefined && !validDimension(size.depth))) {
      setError('Enter dimensions greater than zero and up to 20,000 cm.')
      return false
    }
    if (existing && (size.width !== work.width || size.height !== work.height || size.depth !== work.depth)) {
      const updated = exhibition.artworks.map(a => a.id === work.id ? { ...a, ...size } : a)
      const issue = validatePlacement(existing, updated, exhibition.placements, exhibition.roomVersion)
      if (issue) { setError(issue + ' Return this work to storage to change its size.'); return false }
    }
    setError('')
    return true
  }
  function saveSize(size: Dimensions, requireBoth = false) {
    if (!checkSize(size, requireBoth)) return false
    if (size.width !== work.width || size.height !== work.height || size.depth !== work.depth) patch(size)
    return true
  }
  function updateImageSize(axis: SizeAxis, value: string) {
    const update = axis === 'width' ? setWidth : setHeight
    update(value)
    setEditedAxis(axis)
    if (!value) { setError(''); return }
    if (!validDimension(Number(value))) { setError('Enter a dimension greater than zero and up to 20,000 cm.'); return }
    if (!work.imageAspect) return
    const size = resizeImageSize(work.imageAspect, axis, Number(value))
    if (axis === 'width') setHeight(dimensionInput(size.height))
    else setWidth(dimensionInput(size.width))
    saveSize({ ...size, depth: work.depth }, true)
  }
  function updateSculptureSize(axis: SizeAxis | 'depth', value: string) {
    const next = { width: work.width, height: work.height, depth: work.depth }
    if (axis === 'depth') {
      setDepth(value)
      next.depth = value ? Number(value) : undefined
    } else {
      const update = axis === 'width' ? setWidth : setHeight
      update(value)
      next[axis] = value ? Number(value) : 0
    }
    if (value && !validDimension(Number(value))) {
      setError('Enter a dimension greater than zero and up to 20,000 cm.')
      return
    }
    saveSize(next)
  }
  function loadAspect(image: HTMLImageElement) {
    const aspect = image.naturalWidth / image.naturalHeight
    if (!Number.isFinite(aspect) || aspect <= 0) return
    if (imageWork && (!validDimension(work.width) || !validDimension(work.height))) {
      const size = initialImageSize(work, aspect)
      if (checkSize({ ...size, depth: work.depth }, true)) {
        setWidth(dimensionInput(size.width))
        setHeight(dimensionInput(size.height))
        patch({ ...size, imageAspect: aspect })
        return
      }
    }
    if (work.imageAspect !== aspect) patch({ imageAspect: aspect })
  }
  function changeMedium(medium: Medium) {
    if (existing?.surface === 'floor' && medium !== 'sculpture') {
      setError('Return this sculpture to storage before changing its medium.')
      return
    }
    const changes: Partial<Artwork> = { medium, mount: medium === 'sculpture' ? work.mount || 'floor' : 'wall' }
    if (medium !== 'sculpture' && work.imageAspect && (!validDimension(work.width) || !validDimension(work.height))) {
      const size = initialImageSize(work, work.imageAspect)
      if (!checkSize({ ...size, depth: work.depth }, true)) return
      Object.assign(changes, size)
    }
    setWidth(dimensionInput(changes.width ?? work.width))
    setHeight(dimensionInput(changes.height ?? work.height))
    setEditedAxis(undefined)
    setError('')
    patch(changes)
  }
  function step(next: () => void) {
    if (!work.title.trim()) { setError('Give this work a title.'); return }
    const nextDepth = depth !== dimensionInput(work.depth ?? 0) ? (depth ? Number(depth) : undefined) : work.depth
    if (imageWork) {
      const value = editedAxis === 'width' ? width : height
      if (editedAxis && !validDimension(Number(value))) {
        setError('Enter a dimension greater than zero and up to 20,000 cm.')
        return
      }
      const size = editedAxis && work.imageAspect ? resizeImageSize(work.imageAspect, editedAxis, Number(value)) : work
      if (saveSize({ width: size.width, height: size.height, depth: nextDepth }, true)) next()
      return
    }
    const size = { width: Number(width), height: Number(height), depth: nextDepth }
    // Keep the stored precision whenever the field still displays its committed value.
    if (width === dimensionInput(work.width)) size.width = work.width
    if (height === dimensionInput(work.height)) size.height = work.height
    if (saveSize(size, true)) next()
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
        let replacementSize: Partial<Artwork> = {}
        if (!model) {
          const preview = URL.createObjectURL(file)
          const image = await loadImage(preview).finally(() => URL.revokeObjectURL(preview))
          if (kind === 'image') {
            replacementSize.imageAspect = image.naturalWidth / image.naturalHeight
            if (imageWork) {
              const longEdge = Math.max(work.width, work.height) || 70
              const size = fitImageSize(image.naturalWidth, image.naturalHeight, longEdge)
              if (!checkSize({ ...size, depth: work.depth }, true)) return
              replacementSize = { ...replacementSize, ...size }
            }
          }
        }
        const url = await uploadAsset(file)
        save(current => ({
          ...current,
          cover: kind === 'image' && current.cover === work.image ? url : current.cover,
          artworks: current.artworks.map(a => a.id !== work.id ? a : kind === 'views'
            ? { ...a, views: [...(a.views || []), url] }
            : { ...a, ...replacementSize, [kind]: url }),
        }))
        if (replacementSize.width && replacementSize.height) {
          setWidth(dimensionInput(replacementSize.width))
          setHeight(dimensionInput(replacementSize.height))
          setEditedAxis(undefined)
        }
      }
    } catch (e) { setError(messageFrom(e)) }
    finally { setBusy(''); onBusy(false) }
  }
  return <div className="as-review">
    <figure className="as-plate">
      <div><img src={work.image} alt={work.title || 'Artwork under review'} onLoad={e => loadAspect(e.currentTarget)} onError={() => {
        if (imageWork && !work.imageAspect) setError('Could not read the original image. Replace it to resize this work.')
      }} /></div>
      <figcaption>{mediaNames[work.medium]}</figcaption>
      <label className="as-upload-small"><Plus size={14} /> Replace image<input type="file" disabled={!!busy} accept={mediaAccept} onChange={e => { void attach(Array.from(e.target.files || []), 'image'); e.target.value = '' }} /></label>
    </figure>
    <form className="as-review-form" onSubmit={e => { e.preventDefault(); step(() => !isSingleEdit && index + 1 < exhibition.artworks.length ? onSelect(exhibition.artworks[index + 1].id) : onDone()) }}>
      <div className="as-review-heading"><p className="as-review-count" id="as-review-count">Artwork {index + 1} of {exhibition.artworks.length}</p><h1>Artwork details</h1></div>
      <div className="as-review-fields"><fieldset disabled={!!busy}>
        <label>Title<input autoFocus aria-describedby="as-review-count" maxLength={200} required value={work.title} onChange={e => patch({ title: e.target.value })} /></label>
        <div className={'as-measures' + (imageWork ? ' as-image-measures' : '')}>
          {(['width', 'height'] as const).map(axis => <label key={axis}>{axis === 'width' ? 'Width (cm)' : 'Height (cm)'}
            <input type="number" step="any" min="0" max={20000} required value={axis === 'width' ? width : height}
              readOnly={imageWork && !work.imageAspect}
              onChange={e => imageWork ? updateImageSize(axis, e.target.value) : updateSculptureSize(axis, e.target.value)} />
          </label>)}
          {!imageWork && <label>Depth (cm)<input type="number" step="any" min="0" max={20000} placeholder="Optional" value={depth}
            onChange={e => updateSculptureSize('depth', e.target.value)} /></label>}
        </div>
        {imageWork && <p className="as-note as-proportion-hint">Width and height follow the original image ratio.</p>}
        <label>{finish.label}<input maxLength={400} value={work.texture} placeholder={finish.placeholder} onChange={e => patch({ texture: e.target.value })} /></label>
        <label>Description <small aria-hidden="true">Optional</small><textarea aria-label="Description" maxLength={6000} rows={2}
          value={work.description} onChange={e => patch({ description: e.target.value })} /></label>
        <details className="as-review-extra">
          <summary>Additional details</summary>
          <div className="as-pair">
            <label>Medium<select aria-label="Medium" value={work.medium} onChange={e => changeMedium(e.target.value as Medium)}>
              {choices.map(m => <option key={m} value={m}>{mediaNames[m]}</option>)}
            </select></label>
            <label>Display<select aria-label="Display" value={work.mount || (work.medium === 'sculpture' ? 'floor' : 'wall')} onChange={e => {
              if (existing && (existing.surface === 'floor' ? 'floor' : 'wall') !== e.target.value) {
                setError('Return this work to storage before changing its display.')
                return
              }
              patch({ mount: e.target.value as 'wall' | 'floor' })
            }}><option value="wall">On a wall</option>{work.medium === 'sculpture' && <option value="floor">On the floor</option>}</select></label>
          </div>
          <label>Studio notes <small>Optional</small><textarea maxLength={6000} rows={2} value={work.notes || ''} onChange={e => patch({ notes: e.target.value })} /></label>
          {imageWork && <label>Depth (cm)<input type="number" step="any" min="0" max={20000} value={depth}
            onChange={e => updateSculptureSize('depth', e.target.value)} /></label>}
        </details>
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
        {!isSingleEdit && index > 0 && <button type="button" className="as-quiet" disabled={!!busy} onClick={() => onSelect(exhibition.artworks[index - 1].id)}><ArrowLeft size={15} /> Previous</button>}
        <button className="as-primary" disabled={!!busy}>{isSingleEdit ? 'Save and return' : index + 1 < exhibition.artworks.length ? 'Next artwork' : 'Prepare artworks'}<ArrowRight size={16} /></button>
      </div>
    </form>
  </div>
}
