import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Artwork, Exhibition, RoomVersion } from '../core/types'
import Gallery from '../gallery/Gallery'
import ArtworkReview from './ArtworkReview'
import { formatDimension, mediaNames, mediaTypes, type SaveChanges } from './shared'
import { storageScene } from './storageScene'
import './storage.css'

type Entry = { key: string; artwork: Artwork; exhibition: Exhibition }

function CollectionView({ entries, onInspect, returnTo }: { entries: Entry[]; onInspect: (key: string) => void; returnTo: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const [active, setActive] = useState(returnTo || entries[0]?.key)
  const columns = useRef(1)
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    buttons.current.get(returnTo)?.focus({ preventScroll: true })
  }, [returnTo])
  useEffect(() => {
    const element = canvas.current
    if (!element || fallback) return
    function lost(event: Event) { event.preventDefault(); setFallback(true) }
    element.addEventListener('webglcontextlost', lost)
    let dispose: (() => void) | undefined
    try {
      dispose = storageScene(element, entries.map(entry => entry.artwork), (index, bounds) => {
        const button = buttons.current.get(entries[index].key)
        columns.current = bounds.columns
        if (button) Object.assign(button.style, { left: bounds.left + '%', top: bounds.top + '%', width: bounds.width + '%', height: bounds.height + '%' })
      })
    } catch { setFallback(true) }
    return () => { element.removeEventListener('webglcontextlost', lost); dispose?.() }
  }, [entries, fallback])
  function nextWork(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const perRow = fallback
      ? getComputedStyle(event.currentTarget.parentElement!).gridTemplateColumns.split(' ').length : columns.current
    const moves: Record<string, number> = {
      ArrowRight: index + 1, ArrowLeft: index - 1,
      ArrowDown: index + perRow, ArrowUp: index - perRow, Home: 0, End: entries.length - 1,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    buttons.current.get(entries[Math.max(0, Math.min(entries.length - 1, moves[event.key]))].key)?.focus()
  }
  return <div className={'as-collection-scene' + (fallback ? ' as-collection-flat' : '')} role="group" aria-label="Artwork collection" aria-description="Use the arrow keys to choose a work and Enter to inspect." data-collection-renderer={fallback ? '2d' : 'webgl'}>
    {!fallback && <canvas ref={canvas} aria-hidden="true" />}
    <div className="as-collection-picks">
      {entries.map(({ key, artwork, exhibition }, index) => <button key={key} tabIndex={active === key ? 0 : -1}
        onFocus={() => setActive(key)} onKeyDown={event => nextWork(event, index)} ref={el => {
        if (el) buttons.current.set(key, el)
        else buttons.current.delete(key)
      }} aria-label={'Inspect ' + (artwork.title || 'Untitled artwork') + ' from ' + (exhibition.title || 'Untitled exhibition')}
        onClick={() => onInspect(key)}>
        {fallback && <img src={artwork.image || artwork.views?.[0]} alt="" loading="lazy" />}
        <span>{artwork.title || 'Untitled artwork'}</span>
      </button>)}
    </div>
  </div>
}

// Keep the reference view in place while the artist types. The inspector opens
// the current working copy after the form closes.
function ReviewBackdrop({ artwork, roomVersion }: { artwork: Artwork; roomVersion?: RoomVersion }) {
  const [reference] = useState(() => ({ artworks: [artwork], placements: [], roomVersion, activeArtworkId: artwork.id }))
  return <div className="as-backdrop" inert aria-hidden="true"><Gallery mode="storage" {...reference} /></div>
}

type Props = {
  exhibitions: Exhibition[]
  onSave: (item: Exhibition) => void
  canEdit: boolean
  onBusy: (busy: boolean) => void
  actions?: ReactNode
  onCreate?: () => void
}

export default function StorageCollection({ exhibitions, onSave, canEdit, onBusy, actions, onCreate }: Props) {
  const shows = useMemo(() => exhibitions.filter(show => show.artworks.length)
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id)), [exhibitions])
  const entries = useMemo(() => shows.flatMap(exhibition => exhibition.artworks.map(artwork =>
    ({ key: JSON.stringify([exhibition.id, artwork.id]), exhibition, artwork }))), [shows])
  const [key, setKey] = useState('')
  const [last, setLast] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const selected = entries.find(entry => entry.key === key)
  const exhibition = selected?.exhibition
  const artwork = selected?.artwork
  const current = useRef(exhibition)
  useEffect(() => { current.current = exhibition }, [exhibition])
  useEffect(() => {
    if (!canEdit && editing) {
      setEditing(false)
      setBusy(false)
      onBusy(false)
    }
  }, [canEdit, editing, onBusy])
  function inspect(next: string) { setEditing(false); setKey(next); setLast(next) }
  function collection() { setEditing(false); setKey('') }
  const save: SaveChanges = change => {
    if (!canEdit || !current.current) return
    const next = { ...change(current.current), updatedAt: new Date().toISOString() }
    current.current = next
    onSave(next)
  }
  if (!entries.length) return <section className="as-room-page as-storage-empty">
    <div><h1>Your storage is empty</h1><p>Artworks appear here as you import them into an exhibition.</p>
      {canEdit && onCreate && <button className="as-primary" onClick={onCreate}>Create exhibition <ArrowRight size={15} /></button>}
      {actions}</div>
  </section>
  if (editing && canEdit && exhibition && artwork) return <div className="as-scene">
    <ReviewBackdrop artwork={artwork} roomVersion={exhibition.roomVersion} />
    <div className="as-review-page"><section className="as-review-glass">
      <button className="as-back" disabled={busy} onClick={() => setEditing(false)}><ArrowLeft size={14} /> Back to artwork</button>
      <ArtworkReview key={key} work={artwork} exhibition={exhibition} media={mediaTypes} save={save}
        isSingleEdit onSelect={() => {}} onDone={() => setEditing(false)} onBusy={value => { setBusy(value); onBusy(value) }} />
    </section></div>
  </div>
  const multiple = shows.length > 1
  const dimensions = artwork && artwork.width > 0 && artwork.height > 0
    ? [artwork.width, artwork.height, ...(artwork.depth ? [artwork.depth] : [])].map(formatDimension).join(' × ') + ' cm' : ''
  return <div className="as-room-page as-storage-page">
    <div className="as-storage-view">
      {exhibition && artwork ? <>
        <Gallery key={exhibition.id} mode="storage" artworks={exhibition.artworks} placements={exhibition.placements} roomVersion={exhibition.roomVersion} activeArtworkId={artwork.id} />
        <div className="as-room-bar"><button className="as-chip" autoFocus onClick={collection}><ArrowLeft size={15} /> All artworks</button></div>
      </> : <CollectionView entries={entries} onInspect={inspect} returnTo={last} />}
    </div>
    <section className="as-storage-card">
      <div className="as-storage-work" aria-live="polite">
        <h1>{artwork ? artwork.title || 'Untitled artwork' : 'Artwork storage'}</h1>
        <p className="as-note">{artwork ? [mediaNames[artwork.medium], dimensions, multiple && exhibition?.title].filter(Boolean).join(' · ')
          : entries.length + (entries.length === 1 ? ' artwork' : ' artworks') + ' · Select a work to inspect it.'}</p>
      </div>
      <label className="as-choose-work">Inspect artwork<select aria-label="Inspect artwork" value={selected ? multiple ? key : artwork?.id : ''}
        onChange={event => {
          const value = event.target.value
          if (!value) collection()
          else inspect(multiple ? value : entries.find(entry => entry.artwork.id === value)!.key)
        }}>
        <option value="">All artworks</option>
        {shows.map(show => <optgroup key={show.id} label={show.title || 'Untitled exhibition'}>
          {show.artworks.map(work => <option key={work.id} value={multiple ? JSON.stringify([show.id, work.id]) : work.id}>{work.title || 'Untitled artwork'}</option>)}</optgroup>)}
      </select></label>
      {(actions || (artwork && canEdit)) && <div className="as-actions">
        {artwork && canEdit && <button className="as-quiet" onClick={() => setEditing(true)}>Edit artwork</button>}
        {actions}</div>}
    </section>
  </div>
}
