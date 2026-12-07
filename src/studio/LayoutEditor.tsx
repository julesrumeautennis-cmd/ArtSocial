import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronDown, Eye, Info, Type, X } from 'lucide-react'
import Gallery from '../gallery/Gallery'
import { DEFAULT_LABEL_SIZE, suggestLabelPosition, surfaceSize, validatePlacement } from '../core/layout'
import { ITEM_MIME, WALLS, type Artwork, type Exhibition, type Placement, type Surface } from '../core/types'
import { formatDimension, itemId, surfaceName, type SaveChanges } from './shared'

type Props = {
  exhibition: Exhibition
  surface: Surface
  save: SaveChanges
  onSurface: (value: Surface) => void
  onOverview: () => void
  onPreview: () => void
  onDetails: () => void
  selected?: string
  onSelect: (id: string) => void
  onEdit: (id: string) => void
}

function artworkPosition(placements: Placement[], id: string | undefined, surface: Surface) {
  const location = id ? placements.find(p => p.artworkId === id && p.surface === surface) : undefined
  return (location ? [location.x, location.y] : center(surface)).map(String)
}

function center(surface: Surface): [number, number] {
  const { width, height } = surfaceSize(surface)
  return [width / 2, height / 2]
}

type LabelBox = { id: string; x: string; y: string; width: string; height: string; text: string }

function LibraryHelp() {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const help = useRef<HTMLDivElement>(null)
  function close() {
    setOpen(false)
    setPinned(false)
  }
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !help.current?.contains(event.target)) close()
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return <div ref={help} className="as-library-help" onPointerEnter={e => { if (e.pointerType === 'mouse') setOpen(true) }}
    onPointerLeave={() => { if (!pinned && !help.current?.contains(document.activeElement)) close() }} onBlur={close}>
    <button type="button" className="as-icon" aria-label="Library help" aria-expanded={open} aria-controls="as-library-tip" aria-describedby={open ? "as-library-tip" : undefined}
      onFocus={() => setOpen(true)} onClick={() => { if (pinned) close(); else { setPinned(true); setOpen(true) } }}><Info size={16} /></button>
    <p id="as-library-tip" role="tooltip" hidden={!open}>Drag a work onto the surface. For precise placement, select its image and open Position. Drag an installed work to move it.</p>
  </div>
}

export default function LayoutEditor({ exhibition, surface, save, onSurface, onOverview, onPreview, onDetails, selected, onSelect, onEdit }: Props) {
  const [coords, setCoords] = useState(() => artworkPosition(exhibition.placements, selected, surface))
  const library = useRef<HTMLElement>(null)
  const textToggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const region = library.current
    const target = region?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') || region?.querySelector('h1')
    target?.focus()
  }, [])
  const [drawing, setDrawing] = useState(false)
  const [textOpen, setTextOpen] = useState(false)
  const [positionOpen, setPositionOpen] = useState(false)
  const [box, setBox] = useState<LabelBox | null>(null)
  const [feedback, setFeedback] = useState('')
  const [notice, setNotice] = useState('')
  const { artworks, placements } = exhibition
  const items = artworks.filter(a => (a.mount || (a.medium === 'sculpture' ? 'floor' : 'wall')) === (surface === 'floor' ? 'floor' : 'wall'))
  const active = items.find(a => a.id === selected)
  const dimensions = active ? [active.width, active.height] : []
  if (active?.medium === 'sculpture' && active.depth) dimensions.push(active.depth)
  const placed = placements.find(p => p.artworkId === active?.id && !!active)
  const labels = placements.filter(p => !p.artworkId && p.surface === surface && p.text)
  function startDrag(transfer: DataTransfer, id: string) {
    transfer.setData(ITEM_MIME, id)
    transfer.setData('application/x-artsocial-drag-' + id, id)
    transfer.effectAllowed = 'move'
  }
  function select(work: Artwork) {
    onSelect(work.id)
    setCoords(artworkPosition(placements, work.id, surface))
    setFeedback(''); setNotice(''); setDrawing(false); setBox(null)
  }
  function storePlacement(p: Placement) {
    if (![p.x, p.y].every(Number.isFinite)) { setFeedback('Enter both position coordinates in centimetres.'); return false }
    const issue = validatePlacement(p, artworks, placements, exhibition.roomVersion)
    if (issue) { setFeedback(issue); setNotice(''); return false }
    save(current => ({
      ...current,
      placements: current.placements.some(other => other.id === p.id)
        ? current.placements.map(other => other.id === p.id ? p : other)
        : [...current.placements, p],
    }))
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
    setNotice((artwork?.title || 'Museum label') + ' positioned.')
    if (artwork) {
      onSelect(artwork.id)
      setCoords([String(x), String(y)])
      setBox(null)
      setDrawing(false)
    } else if (box?.id === next.id) {
      setBox({ ...box, x: String(x), y: String(y) })
    }
  }
  function pick(id: string) {
    if (drawing) return
    const placement = placements.find(p => p.id === id)
    if (placement?.text && !placement.artworkId) {
      openBox(placement)
      return
    }
    const artwork = artworks.find(a => a.id === (placement?.artworkId || id))
    if (artwork) select(artwork)
  }
  function openBox(p: Placement) {
    setTextOpen(true)
    onSelect(''); setDrawing(false); setFeedback('')
    setBox({ id: p.id, x: String(p.x), y: String(p.y), width: String(p.width ?? 100), height: String(p.height ?? 40), text: p.text ?? '' })
  }
  function newBox(start?: [number, number], end?: [number, number]) {
    if (surface === 'floor') return
    const drawn = start && end
    const [x, y] = drawn
      ? [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
      : suggestLabelPosition(exhibition, surface, selected)
    openBox({
      id: itemId(), surface,
      x, y,
      width: drawn ? Math.abs(start[0] - end[0]) : DEFAULT_LABEL_SIZE.width,
      height: drawn ? Math.abs(start[1] - end[1]) : DEFAULT_LABEL_SIZE.height,
    })
  }
  function remove(id: string) {
    save(current => ({ ...current, placements: current.placements.filter(p => p.id !== id) }))
    setBox(null); setFeedback(''); setNotice('Removed from the gallery.')
  }
  return <div className="as-layout">
    <div className="as-canvas">
      <Gallery mode={surface === 'floor' ? 'floor' : 'wall'} wall={surface === 'floor' ? undefined : surface} artworks={artworks} placements={placements} activeArtworkId={selected || box?.id} drawLabel={drawing} roomVersion={exhibition.roomVersion}
        onPick={pick} onPlace={place}
        onDrawLabel={(s, a, b) => { if (s === surface && drawing) newBox(a, b) }} />
      <div className="as-floating-tools"><button className="as-chip" onClick={onOverview}><ArrowLeft size={15} /> Overview</button><button className="as-chip" onClick={onPreview}><Eye size={16} /> Step back</button></div>
      {drawing && <div className="as-canvas-hint">Drag on the wall to size the label.</div>}
      {feedback && <p className="as-placement-error" role="alert">{feedback}</p>}
    </div>
    <aside className="as-inspector">
      <section className="as-library" ref={library} aria-labelledby="as-library-heading">
        <div className="as-library-heading"><h1 id="as-library-heading" tabIndex={-1}>Library</h1><LibraryHelp /></div>
        <div className="as-work-list">{items.map(work => {
          const installed = placements.find(p => p.artworkId === work.id)
          return <button key={work.id} className={'as-work-row' + (selected === work.id ? ' is-selected' : '')} aria-pressed={selected === work.id} draggable
            onDragStart={e => { startDrag(e.dataTransfer, installed?.id || work.id); select(work) }}
            onClick={() => select(work)}><img src={work.image} alt="" /><span><strong>{work.title}</strong><small>{installed ? surfaceName(installed.surface) : 'In storage'}</small></span></button>
        })}</div>
        {!items.length && <p className="as-note">No works assigned to this display type.</p>}
        {active && <div className="as-selected-details">
          <span>{dimensions.map(formatDimension).join(' × ')} cm</span>
          <button type="button" className="as-link" aria-label="Edit selected artwork" onClick={() => onEdit(active.id)}>Edit artwork</button>
        </div>}
      </section>
      <div className="as-layout-tools">
        <label className="as-wall-control"><span>Surface</span>
          <select aria-label="Editing surface" value={surface} onChange={e => onSurface(e.target.value as Surface)}>
            {[...WALLS, 'floor' as const].map(s => <option key={s} value={s}>{surfaceName(s)}</option>)}
          </select>
        </label>
        {surface !== 'floor' && <section className="as-inspector-section">
          <h2><button type="button" className="as-disclosure" ref={textToggle} aria-expanded={textOpen} aria-controls="as-text-controls" onClick={() => {
            setTextOpen(!textOpen)
            if (textOpen) setDrawing(false)
          }}>Text <ChevronDown size={14} /></button></h2>
          <div id="as-text-controls" className="as-section-content" hidden={!textOpen}>
            {labels.map(p => <button className="as-label-row" key={p.id} onClick={() => openBox(p)} draggable onDragStart={e => startDrag(e.dataTransfer, p.id)}><Type size={14} /><span>{p.text}</span></button>)}
            {!box && <div className="as-row">
              {!drawing && <button className="as-quiet" onClick={() => newBox()}>Add museum label</button>}
              <button className="as-link" aria-pressed={drawing} onClick={() => {
                setDrawing(!drawing)
                onSelect('')
                setFeedback('')
                setNotice('')
              }}>{drawing ? 'Cancel drawing' : 'Draw label'}</button>
            </div>}
            {box && <form className="as-box-form" onSubmit={e => {
              e.preventDefault()
              if (!box.text.trim()) { setFeedback('Enter the label text.'); return }
              if (storePlacement({ id: box.id, surface, x: Number(box.x), y: Number(box.y), width: Number(box.width), height: Number(box.height), text: box.text })) {
                setBox(null)
                setNotice('Label saved.')
                textToggle.current?.focus()
              }
            }}>
              <div>
                <label htmlFor="as-label-text">Label text</label>
                <textarea id="as-label-text" maxLength={2000} autoFocus required value={box.text} rows={3} onChange={e => setBox({ ...box, text: e.target.value })} />
              </div>
              <div className="as-pair">{(['x', 'y', 'width', 'height'] as const).map((k, i) => <label key={k}>{['From left', 'Above floor', 'Width', 'Height'][i]} (cm)<input required min={i > 1 ? 0.01 : undefined} step="any" type="number" value={box[k]} onChange={e => setBox({ ...box, [k]: e.target.value })} /></label>)}</div>
              <div className="as-row"><button className="as-quiet">Save label</button><button className="as-icon" type="button" aria-label="Cancel label" onClick={() => { setBox(null); setFeedback(''); textToggle.current?.focus() }}><X size={16} /></button></div>
              {labels.some(p => p.id === box.id) && <button className="as-link" type="button" onClick={() => { remove(box.id); textToggle.current?.focus() }}>Remove label</button>}
            </form>}
          </div>
        </section>}
        <section className="as-inspector-section">
          <h2><button type="button" className="as-disclosure" aria-expanded={positionOpen} aria-controls="as-position-controls" onClick={() => setPositionOpen(!positionOpen)}>
            Position <ChevronDown size={14} />
          </button></h2>
          <div id="as-position-controls" className="as-section-content" hidden={!positionOpen}>
            {active ? <form className="as-section-content" onSubmit={e => { e.preventDefault(); place(surface, Number(coords[0]), Number(coords[1]), active.id) }}>
              <div className="as-pair">{[surface === 'floor' ? 'From west (cm)' : 'From left (cm)', surface === 'floor' ? 'From north (cm)' : 'Above floor (cm)'].map((label, i) => <label key={label}>{label}<input required type="number" step="any" value={coords[i]} onChange={e => setCoords(coords.map((v, n) => n === i ? e.target.value : v))} /></label>)}</div>
              <button className="as-quiet">{placed ? 'Move artwork here' : 'Place artwork'}</button>
              {placed && <button type="button" className="as-link" onClick={() => remove(placed.id)}>Return to storage</button>}
            </form> : <p className="as-note">Select an artwork to enter its position.</p>}
          </div>
        </section>
      </div>
      {notice && <p className="as-note" role="status">{notice}</p>}
      <button className="as-primary" onClick={onDetails}>Exhibition details<ArrowRight size={15} /></button>
    </aside>
  </div>
}
