import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Artwork, Exhibition, RoomVersion } from '../core/types'
import Gallery from '../gallery/Gallery'
import ArtworkReview from './ArtworkReview'
import { formatDimension, mediaNames, mediaTypes, type SaveChanges } from './shared'
import CollectionGrid from './CollectionGrid'
import './storage.css'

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
  const shows = useMemo(() => exhibitions.filter(show => !show.museumId && show.artworks.length)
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
  const details = <section className="as-storage-card">
    <div className="as-storage-work" aria-live="polite">
      <h1>{artwork ? artwork.title || 'Untitled artwork' : 'Artwork storage'}</h1>
      <p className="as-note">{artwork ? [mediaNames[artwork.medium], dimensions, multiple && exhibition?.title].filter(Boolean).join(' · ')
        : entries.length + (entries.length === 1 ? ' artwork' : ' artworks')}</p>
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
  return <div className={artwork ? 'as-room-page as-storage-page' : 'as-storage-overview'}>
    {!artwork && details}
    <div className="as-storage-view">
      {exhibition && artwork ? <>
        <Gallery key={exhibition.id} mode="storage" artworks={exhibition.artworks} placements={exhibition.placements} roomVersion={exhibition.roomVersion} activeArtworkId={artwork.id} />
        <div className="as-room-bar"><button className="as-chip" autoFocus onClick={collection}><ArrowLeft size={15} /> All artworks</button></div>
      </> : <CollectionGrid entries={entries} onInspect={inspect} returnTo={last} />}
    </div>
    {artwork && details}
  </div>
}
