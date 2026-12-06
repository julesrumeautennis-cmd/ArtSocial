import { useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, GripVertical, Move, Type, X } from 'lucide-react'
import Gallery from '../gallery/Gallery'
import { surfaceSize, validatePlacement } from '../core/layout'
import { ITEM_MIME, WALLS, type Artwork, type Exhibition, type Placement, type Surface } from '../core/types'
import { itemId, surfaceName, type SaveChanges } from './shared'

type Props = {
  exhibition: Exhibition
  surface: Surface
  save: SaveChanges
  onSurface: (value: Surface) => void
  onOverview: () => void
  onPreview: () => void
  onDetails: () => void
}

function center(surface: Surface): [number, number] {
  const { width, height } = surfaceSize(surface)
  return [width / 2, height / 2]
}

type LabelBox = { id: string; x: string; y: string; width: string; height: string; text: string }

export default function LayoutEditor({ exhibition, surface, save, onSurface, onOverview, onPreview, onDetails }: Props) {
  const [selected, setSelected] = useState('')
  const [coords, setCoords] = useState(() => center(surface).map(String))
  const [drawing, setDrawing] = useState(false)
  const [box, setBox] = useState<LabelBox | null>(null)
  const [feedback, setFeedback] = useState('')
  const [notice, setNotice] = useState('')
  const { artworks, placements } = exhibition
  const bounds = surfaceSize(surface)
  const items = artworks.filter(a => (a.mount || (a.medium === 'sculpture' ? 'floor' : 'wall')) === (surface === 'floor' ? 'floor' : 'wall'))
  const active = items.find(a => a.id === selected)
  const placed = placements.find(p => p.artworkId === active?.id && !!active)
  const labels = placements.filter(p => !p.artworkId && p.surface === surface && p.text)
  function startDrag(transfer: DataTransfer, id: string) {
    transfer.setData(ITEM_MIME, id)
    transfer.setData('application/x-artsocial-drag-' + id, id)
    transfer.effectAllowed = 'move'
  }
  function select(work: Artwork) {
    const location = placements.find(p => p.artworkId === work.id && p.surface === surface)
    setSelected(work.id)
    setCoords((location ? [location.x, location.y] : center(surface)).map(String))
    setFeedback(''); setNotice(''); setDrawing(false); setBox(null)
  }
  function storePlacement(p: Placement) {
    if (![p.x, p.y].every(Number.isFinite)) { setFeedback('Enter both position coordinates in centimetres.'); return false }
    const others = placements.filter(other => other.id !== p.id)
    const issue = validatePlacement(p, artworks, others)
    if (issue) { setFeedback(issue); setNotice(''); return false }
    save(current => ({ ...current, placements: [...current.placements.filter(other => other.id !== p.id), p] }))
    setFeedback('')
    return true
  }
  function place(target: Surface, x: number, y: number, id?: string) {
    if ((!id && (drawing || box)) || target !== surface) return
    const key = id || selected
    const previous = placements.find(p => p.id === key || (!!key && p.artworkId === key))
    const artworkId = previous?.artworkId || key
    const artwork = artworks.find(a => a.id === artworkId)
    if (!artwork && !previous?.text) return
    const next = { ...(previous || { id: itemId(), artworkId }), surface: target, x, y }
    if (!storePlacement(next)) return
    setNotice((artwork?.title || 'Wall text') + ' positioned.')
    if (artwork) { setSelected(artwork.id); setCoords([String(x), String(y)]); setBox(null); setDrawing(false) }
    else openBox(next)
  }
  function openBox(p: Placement) {
    setSelected(''); setDrawing(false); setFeedback('')
    setBox({ id: p.id, x: String(p.x), y: String(p.y), width: String(p.width ?? 100), height: String(p.height ?? 40), text: p.text ?? '' })
  }
  function newBox(start?: [number, number], end?: [number, number]) {
    const [cx, cy] = center(surface)
    const drawn = start && end
    openBox({
      id: itemId(), surface,
      x: drawn ? (start[0] + end[0]) / 2 : cx, y: drawn ? (start[1] + end[1]) / 2 : cy,
      width: drawn ? Math.max(1, Math.abs(start[0] - end[0])) : 100,
      height: drawn ? Math.max(1, Math.abs(start[1] - end[1])) : 40,
    })
  }
  function remove(id: string) {
    save(current => ({ ...current, placements: current.placements.filter(p => p.id !== id) }))
    setBox(null); setFeedback(''); setNotice('Removed from the gallery.')
  }
  return <div className="as-layout">
    <div className="as-canvas">
      <Gallery mode={surface === 'floor' ? 'floor' : 'wall'} wall={surface === 'floor' ? undefined : surface} artworks={artworks} placements={placements} activeArtworkId={selected || undefined} drawLabel={drawing}
        onPick={id => { const work = artworks.find(a => a.id === id); if (work && !drawing) select(work) }} onPlace={place}
        onDrawLabel={(s, a, b) => { if (s === surface && drawing) newBox(a, b) }} />
      <div className="as-floating-tools"><button className="as-chip" onClick={onOverview}><ArrowLeft size={15} /> Overview</button><button className="as-chip" onClick={onPreview}><Eye size={16} /> Step back</button></div>
      {drawing && <div className="as-canvas-hint">Drag across the wall to draw a text box.</div>}
    </div>
    <aside className="as-inspector">
      <header><span className="as-kicker">Installation</span><h1>{surfaceName(surface)}</h1><p className="as-note">{bounds.width} × {bounds.height} cm</p>
        <select aria-label="Editing surface" value={surface} onChange={e => onSurface(e.target.value as Surface)}>{[...WALLS, 'floor' as const].map(s => <option key={s} value={s}>{surfaceName(s)}</option>)}</select>
      </header>
      <div className="as-inspector-section"><h2>Artworks <small>{items.length}</small></h2>
        <p className="as-note">Drag a work into place, or select it to enter its position.</p>
        <div className="as-work-list">{items.map(work => {
          const installed = placements.find(p => p.artworkId === work.id)
          return <button key={work.id} className={'as-work-row' + (selected === work.id ? ' is-selected' : '')} aria-pressed={selected === work.id} draggable
            onDragStart={e => { startDrag(e.dataTransfer, installed?.id || work.id); select(work) }}
            onClick={() => select(work)}><img src={work.image} alt="" /><span><strong>{work.title}</strong><small>{work.width} × {work.height} cm · {installed ? surfaceName(installed.surface) : 'In storage'}</small></span><GripVertical size={15} /></button>
        })}</div>
        {!items.length && <p className="as-note">No works assigned to this display type.</p>}
      </div>
      {active && <form className="as-inspector-section" onSubmit={e => { e.preventDefault(); place(surface, Number(coords[0]), Number(coords[1]), active.id) }}>
        <h2>Position <Move size={15} /></h2>
        <div className="as-pair">{[surface === 'floor' ? 'From west (cm)' : 'From left (cm)', surface === 'floor' ? 'From north (cm)' : 'Above floor (cm)'].map((label, i) => <label key={label}>{label}<input required type="number" step="any" value={coords[i]} onChange={e => setCoords(coords.map((v, n) => n === i ? e.target.value : v))} /></label>)}</div>
        <button className="as-quiet">{placed ? 'Move artwork here' : 'Place artwork'}</button>
        {placed && <button type="button" className="as-link" onClick={() => remove(placed.id)}>Return to storage</button>}
      </form>}
      {surface !== 'floor' && <div className="as-inspector-section">
        <h2>Wall text <Type size={15} /></h2>
        {labels.map(p => <button className="as-label-row" key={p.id} onClick={() => openBox(p)} draggable onDragStart={e => { startDrag(e.dataTransfer, p.id) }}><Type size={14} /><span>{p.text}</span><GripVertical size={14} /></button>)}
        {!box && <div className="as-row"><button className="as-quiet" aria-pressed={drawing} onClick={() => { setDrawing(!drawing); setSelected(''); setFeedback(''); setNotice('') }}>{drawing ? 'Cancel drawing' : 'Draw text box'}</button><button className="as-link" onClick={() => newBox()}>Enter size</button></div>}
        {box && <form className="as-box-form" onSubmit={e => {
          e.preventDefault()
          if (!box.text.trim()) { setFeedback('Write some wall text first.'); return }
          if (storePlacement({ id: box.id, surface, x: Number(box.x), y: Number(box.y), width: Number(box.width), height: Number(box.height), text: box.text.trim() })) { setBox(null); setNotice('Wall text saved.') }
        }}>
          <label>Text<textarea maxLength={2000} autoFocus required value={box.text} rows={3} onChange={e => setBox({ ...box, text: e.target.value })} /></label>
          <div className="as-pair">{(['x', 'y', 'width', 'height'] as const).map((k, i) => <label key={k}>{['From left', 'Above floor', 'Width', 'Height'][i]} (cm)<input required min={i > 1 ? 0.01 : undefined} step="any" type="number" value={box[k]} onChange={e => setBox({ ...box, [k]: e.target.value })} /></label>)}</div>
          <div className="as-row"><button className="as-quiet">Save text</button><button className="as-icon" type="button" aria-label="Cancel wall text" onClick={() => setBox(null)}><X size={16} /></button></div>
          {labels.some(p => p.id === box.id) && <button className="as-link" type="button" onClick={() => remove(box.id)}>Remove text</button>}
        </form>}
      </div>}
      {feedback && <p className="as-error" role="alert">{feedback}</p>}
      {notice && <p className="as-note" role="status">{notice}</p>}
      <button className="as-primary" onClick={onDetails}>Exhibition details<ArrowRight size={15} /></button>
    </aside>
  </div>
}
