import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera, Check, ChevronDown, Circle, Eye, Image as ImageIcon, Plus, X } from 'lucide-react'
import Gallery from '../gallery/Gallery'
import Visit from '../gallery/Visit'
import { validatePlacement } from '../core/layout'
import { getMuseumTemplate, museumTemplates } from '../core/museums'
import { ROOM_OPTIONS } from '../core/rooms'
import StorageCollection from './StorageCollection'
import { WALLS, type StudioProps, type Surface, type RoomVersion } from '../core/types'
import ArtworkReview from './ArtworkReview'
import LayoutEditor from './LayoutEditor'
import { ImportWorks, PrepareWorks } from './ImportWorks'
import { mediaNames, mediaTypes, messageFrom, requireMeasurements, restore, sessionKey, surfaceName, type SaveChanges, type Stage, type Workspace } from './shared'
import './studio.css'

const icons = { painting: ImageIcon, photograph: Camera }
const studioSteps = ['Import', 'Review', 'Storage', 'Arrange', 'Publish']
const stepForStage: Partial<Record<Stage, number>> = { materials: 0, import: 0, review: 1, prepare: 1, storage: 2, overview: 3, editor: 3, preview: 3, details: 4 }

export default function Studio(props: StudioProps) { return <WorkspaceView key={props.exhibition.id} {...props} /> }

function WorkspaceView({ exhibition, onSave, onPublish, onExit }: StudioProps) {
  const [workspace, setWorkspace] = useState(() => restore(exhibition))
  const { stage, media, artworkId, surface } = workspace
  const museum = getMuseumTemplate(exhibition.museumId)
  const editingStored = !!workspace.editingStored
  const reviewBack = workspace.reviewBack || (editingStored ? 'storage' : 'import')
  const stepStage = stage === 'review' && editingStored ? reviewBack : stage === 'preview' ? workspace.previewBack || 'overview' : stage
  const activeStep = museum ? undefined : stepForStage[stepStage]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const previewBack = workspace.previewBack || 'overview'
  const [published, setPublished] = useState(false)
  const [surfaceMenu, setSurfaceMenu] = useState(false)
  const surfaceButton = useRef<HTMLButtonElement>(null)
  const current = useRef(exhibition)
  useEffect(() => { current.current = exhibition }, [exhibition])
  const collection = useMemo(() => [exhibition], [exhibition])
  const installedCount = exhibition.placements.filter(p => p.artworkId).length
  const art = exhibition.artworks.find(a => a.id === artworkId) || exhibition.artworks[0]
  useEffect(() => {
    try { localStorage.setItem(sessionKey(exhibition), JSON.stringify(workspace)) } catch { /* The exhibition itself is saved by the parent. */ }
  }, [workspace, exhibition.artistId, exhibition.id])
  const save: SaveChanges = change => {
    const next = { ...change(current.current), updatedAt: new Date().toISOString() }
    current.current = next
    onSave(next)
  }
  function go(next: Stage, changes: Partial<Workspace> = {}) {
    setError(''); setSurfaceMenu(false)
    const draft = current.current
    setWorkspace(w => requireMeasurements({ ...w, ...changes, stage: next }, draft))
  }
  function chooseRoom(version: RoomVersion) {
    const draft = current.current
    for (const placement of draft.placements) {
      const issue = validatePlacement(placement, draft.artworks, draft.placements, version)
      if (issue) {
        const name = draft.artworks.find(work => work.id === placement.artworkId)?.title || 'Museum label'
        setError(name + ' · ' + surfaceName(placement.surface) + '. ' + issue + ' Adjust its position in Arrange gallery, then choose the room again.')
        return
      }
    }
    setError('')
    save(c => ({ ...c, roomVersion: version, museumId: undefined, cover: c.museumId ? '' : c.cover }))
  }
  const canChooseMuseum = stage === 'start' && !exhibition.artworks.length && !exhibition.placements.length
  const roomChoice = <label className="as-room-choice">Gallery room
    <select value={exhibition.museumId || exhibition.roomVersion || ''} onChange={e => {
      const selected = getMuseumTemplate(e.target.value)
      if (!selected) return chooseRoom(e.target.value as RoomVersion)
      setError('')
      save(c => ({ ...c, museumId: selected.id, roomVersion: undefined, cover: selected.cover }))
    }}>
      {!exhibition.roomVersion && !museum && <option value="" disabled>Original room</option>}
      <optgroup label="Install your artworks">{ROOM_OPTIONS.map(room => <option key={room.value} value={room.value}>{room.label}</option>)}</optgroup>
      {canChooseMuseum && <optgroup label="Existing museums">{museumTemplates.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</optgroup>}
    </select></label>
  function editSurface(s: Surface) { go('editor', { surface: s }) }
  function preview() { go('preview', { previewBack: stage }) }
  function back() {
    switch (stage) {
      case 'start': onExit(); break
      case 'materials': go('start'); break
      case 'import': go('materials'); break
      case 'review': go(reviewBack); break
      case 'prepare': go('review'); break
      case 'storage': go('review', { editingStored: false, reviewBack: undefined }); break
      case 'overview': go('storage'); break
      case 'editor': go('overview'); break
      case 'preview': go(previewBack); break
      case 'details': go(museum ? 'start' : 'overview'); break
    }
  }
  async function publish() {
    if (busy) return
    const draft = current.current
    if (!draft.title.trim() || !draft.artist.trim()) { setError('Enter an exhibition title and artist name.'); return }
    if (!museum && !draft.placements.some(p => p.artworkId)) { setError('Place at least one artwork in the gallery before publishing.'); return }
    for (const p of draft.placements) {
      const issue = validatePlacement(p, draft.artworks, draft.placements, draft.roomVersion)
      if (issue) { setError(surfaceName(p.surface) + ' — ' + issue); return }
    }
    setBusy(true); setError('')
    try {
      await onPublish({ ...draft, title: draft.title.trim(), artist: draft.artist.trim(), status: 'published', updatedAt: new Date().toISOString() })
      setPublished(true)
    } catch (reason) { setError(messageFrom(reason)) }
    finally { setBusy(false) }
  }
  if (museum && stage === 'preview') return <Visit exhibition={{ ...exhibition, status: 'draft', artworks: museum.artworks }} onExit={back} />
  const backdrop = <div className="as-backdrop" aria-hidden="true" inert>{museum ? <img src={museum.cover} alt="" /> : <Gallery mode="visit" artworks={exhibition.artworks} placements={exhibition.placements} roomVersion={exhibition.roomVersion} />}</div>
  const onboarding = ['start', 'materials', 'import', 'prepare', 'details'].includes(stage)
  return <main className="as-studio">
    <header className="as-top">
      <div className="as-brand"><span className="as-brand-mark" aria-hidden="true"><i /><i /><i /></span><span>ArtSocial</span></div>
      <span className="as-top-rule" /><span className="as-studio-name">Artist studio</span>
      <div className="as-top-right">{activeStep !== undefined && <ol className="as-stage" aria-label="Exhibition progress">
        {studioSteps.map((step, index) => <li key={step} aria-current={index === activeStep ? 'step' : undefined}>{step}</li>)}
      </ol>}
        <button className="as-exit" disabled={busy} onClick={onExit}>Exit studio <X size={15} /></button></div>
    </header>
    {onboarding && <div className="as-scene">
      {backdrop}
      <div className="as-scene-overlay">
        <section className={'as-glass as-' + stage}>
          {stage !== 'start' && !published && <button className="as-back" disabled={busy} onClick={back}><ArrowLeft size={14} /> Back</button>}
          {stage === 'start' && <div className="as-step-columns">
            <h1>Create an<br /><em>exhibition.</em></h1>
            <div className="as-step-action"><p className="as-lede">{museum ? `Introduce visitors to ${museum.title} by ${museum.artist}. The museum’s existing installation is part of your exhibition.` : 'Choose a room for your artworks or introduce a collection from an existing museum.'}</p>
              {roomChoice}
              {error && <p className="as-error" role="alert">{error}</p>}
              <button className="as-primary" onClick={() => go(museum ? 'details' : 'materials')}>Start exhibition<ArrowRight size={17} /></button></div>
          </div>}
          {stage === 'materials' && <div className="as-step-columns"><div><h1>What will you<br /><em>exhibit?</em></h1>
            <p className="as-lede">Select all the media in your exhibition.</p></div>
            <div className="as-step-action"><div className="as-media-grid">{mediaTypes.map((m, index) => { const Icon = icons[m]; const chosen = media.includes(m)
              return <button key={m} autoFocus={index === 0} aria-pressed={chosen} className={'as-medium' + (chosen ? ' is-selected' : '')} onClick={() => setWorkspace(w => ({ ...w, media: w.media.includes(m) ? w.media.filter(value => value !== m) : [...w.media, m] }))}><Icon size={24} strokeWidth={1.25} /><span>{mediaNames[m]}</span>{chosen ? <Check size={14} /> : <Circle size={12} />}</button>
            })}</div>
            <button className="as-primary" disabled={!media.length} onClick={() => go('import')}>Continue to import<ArrowRight size={16} /></button></div></div>}
          {stage === 'import' && <ImportWorks artworks={exhibition.artworks} media={media} save={save} onBusy={setBusy} onStorage={() => go('storage')} onReview={id => { go('review', { artworkId: id, editingStored: false, reviewBack: undefined }) }} />}
          {stage === 'prepare' && <PrepareWorks artworks={exhibition.artworks} onReady={() => go('storage')} onBack={() => go('review')} />}
          {stage === 'details' && (published ? <><span className="as-eyebrow"><Check size={16} /> Published</span><h1>Your exhibition<br /><em>is open.</em></h1><p className="as-lede">{exhibition.title} · {exhibition.artist}</p><button className="as-primary" onClick={onExit}>Return to dashboard<ArrowRight size={16} /></button></> :
            <form className="as-step-columns" onSubmit={e => { e.preventDefault(); void publish() }}><div><h1>Exhibition details</h1>
                <p className="as-note">{museum ? `${museum.title} · ${museum.artist} · ${museum.artworks.length} works. Your title and introduction accompany the museum visit.` : `${installedCount} of ${exhibition.artworks.length} artworks installed. Works in storage stay out of the visitor gallery.`}</p></div>
              <div className="as-step-action"><fieldset disabled={busy}><label>Exhibition title<input autoFocus maxLength={180} required value={exhibition.title} onChange={e => save(c => ({ ...c, title: e.target.value }))} /></label>
                <label>{museum ? 'Curated by' : 'Artist name'}<input maxLength={140} required value={exhibition.artist} onChange={e => save(c => ({ ...c, artist: e.target.value }))} /></label>
                <label>Description <small>Optional</small><textarea maxLength={6000} rows={3} value={exhibition.description} onChange={e => save(c => ({ ...c, description: e.target.value }))} /></label></fieldset>
              {error && <p className="as-error" role="alert">{error}</p>}
              <div className="as-actions"><button disabled={busy} className="as-quiet" type="button" onClick={preview}><Eye size={15} /> Preview</button><button className="as-primary" disabled={busy}>{busy ? 'Publishing…' : 'Publish exhibition'}<ArrowRight size={15} /></button></div>
              </div></form>)}
        </section>
      </div>
    </div>}
    {stage === 'review' && art && <div className="as-scene">{backdrop}<div className="as-review-page"><section className="as-review-glass">
      <button className="as-back" disabled={busy} onClick={back}><ArrowLeft size={14} />
        {reviewBack === 'editor' ? 'Layout' : reviewBack === 'storage' ? 'Storage' : 'Import'}</button>
      <ArtworkReview key={art.id} exhibition={exhibition} work={art} media={media} save={save}
        onSelect={id => go('review', { artworkId: id })} onDone={() => go(editingStored ? reviewBack : 'prepare')}
        onBusy={setBusy} isSingleEdit={editingStored} />
    </section></div></div>}
    {stage === 'storage' && <StorageCollection exhibitions={collection} canEdit onSave={onSave} onBusy={setBusy} actions={<>
      <button className="as-link" onClick={() => go(media.length ? 'import' : 'materials')}><Plus size={15} /> Import more</button>
      {roomChoice}
      <button className="as-primary" onClick={() => go('overview')}>Arrange gallery<ArrowRight size={16} /></button>
      {error && <p className="as-error" role="alert">{error}</p>}
    </>} />}
    {stage === 'overview' && <div className="as-room-page">
      <div className="as-room-view"><Gallery mode="overview" artworks={exhibition.artworks} placements={exhibition.placements} roomVersion={exhibition.roomVersion} onSurfaceSelect={editSurface} /></div>
      <div className="as-room-bar"><button className="as-chip" onClick={() => go('storage')}><ArrowLeft size={15} /> Storage</button><button className="as-chip" onClick={preview}><Eye size={15} /> Step back</button></div>
      <section className="as-overview-card"><h1>Gallery overview</h1>
        {roomChoice}
        {error && <p className="as-error" role="alert">{error}</p>}
        <div className="as-row"><button className="as-quiet" autoFocus ref={surfaceButton} aria-controls={surfaceMenu ? "as-surface-menu" : undefined} aria-expanded={surfaceMenu} onClick={() => setSurfaceMenu(!surfaceMenu)}>Select surface<ChevronDown size={15} /></button>{installedCount > 0 && <button className="as-primary" onClick={() => go('details')}>Exhibition details<ArrowRight size={15} /></button>}</div>
        {surfaceMenu && <div className="as-surface-menu" id="as-surface-menu" onKeyDown={e => {
          if (e.key === 'Escape') { setSurfaceMenu(false); surfaceButton.current?.focus() }
        }}>{[...WALLS, 'floor' as const].map((s, index) => <button autoFocus={index === 0} key={s} onClick={() => editSurface(s)}>{surfaceName(s)}<ArrowRight size={13} /></button>)}</div>}
      </section>
    </div>}
    {stage === 'editor' && <LayoutEditor key={surface} surface={surface} exhibition={exhibition} save={save} onOverview={() => go('overview')} onSurface={editSurface} onPreview={preview} onDetails={() => go('details')} selected={workspace.layoutArtworkId}
      onSelect={id => setWorkspace(current => ({ ...current, layoutArtworkId: id }))}
      onEdit={id => go('review', { artworkId: id, editingStored: true, reviewBack: 'editor' })} />}
    {stage === 'preview' && <div className="as-room-page"><div className="as-room-view"><Gallery mode="visit" wall={previewBack === 'editor' && surface !== 'floor' ? surface : undefined} artworks={exhibition.artworks} placements={exhibition.placements} roomVersion={exhibition.roomVersion} /></div><div className="as-room-bar"><button className="as-chip" autoFocus onClick={back}><ArrowLeft size={15} /> {previewBack === 'editor' ? 'Back to editor' : previewBack === 'details' ? 'Exhibition details' : 'Gallery overview'}</button><span><Eye size={16} /> Visitor preview</span></div></div>}
  </main>
}
