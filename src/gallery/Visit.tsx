import { formatCentimetres } from '../core/artwork-size'
import { Fragment, lazy, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Hand, Link2, UserRound, X } from 'lucide-react'
import type { Artwork, Profile, VisitProps } from '../core/types'
import { getMuseumTemplate } from '../core/museums'
import { hasLabelText, labelParagraphs } from './labelTypography'
import './gallery.css'

const GalleryScene = lazy(() => import('./Gallery').then(module => ({ default: module.GalleryScene })))

function MuseumTour({ title, url }: { title: string; url: string }) {
  const [loading, setLoading] = useState(true)
  return <div className="ag-museum-tour">
    {loading && <p role="status">Opening the museum tour…</p>}
    <iframe title={title + ' museum tour'} src={url} allowFullScreen
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      onLoad={event => {
        setLoading(false)
        if (document.activeElement === document.body) event.currentTarget.focus()
      }}/>
  </div>
}

function ArtRecord({ art, artist, sourceUrl, onBack }: { art: Artwork, artist: string, sourceUrl?: string, onBack: () => void }) {
  const [index, setIndex] = useState(0)
  const photos = [...new Set([art.image, ...(art.views || [])].filter(Boolean))]
  const url = photos[index]
  return <div className="ag-record">
    <div className="ag-record-photo">
      {url && <img src={url} alt={art.title + (index ? ', supplied view ' + (index + 1) : '')}/>}
      {photos.length > 1 && <div className="ag-photo-steps"><button aria-label="Previous photograph" onClick={() => setIndex((index + photos.length - 1) % photos.length)}><ChevronLeft/></button><span>{index + 1} / {photos.length}</span><button aria-label="Next photograph" onClick={() => setIndex((index + 1) % photos.length)}><ChevronRight/></button></div>}
    </div>
    <div className="ag-record-copy"><button className="ag-text-button" onClick={onBack}><ArrowLeft size={15}/> Works</button>
      <p className="ag-author">{artist}</p><h2>{art.title}</h2>
      <p className="ag-facts">{art.texture || art.medium}<br/>{[art.width, art.height, ...(art.depth ? [art.depth] : [])].map(formatCentimetres).join(' × ')} cm</p>
      {art.description && <p className="ag-description">{art.description}</p>}
      {art.medium === 'sculpture' && !art.model && <p className="ag-facts">Where the outline can be isolated, the gallery estimates a volume from the supplied views. Grey surfaces represent unphotographed angles.{!art.depth && ' Depth is unspecified.'}</p>}
      {(sourceUrl || url) && <a className="ag-text-button ag-original" href={sourceUrl || url} target="_blank" rel="noreferrer">{sourceUrl ? 'View image source' : 'Open original image'} <ArrowUpRight size={15}/></a>}
    </div>
  </div>
}

function ArtistRecord({ profile, curator }: { profile: Profile; curator: boolean }) {
  function webLink(raw?: string, base?: string) {
    if (!raw?.trim()) return undefined
    try {
      const url = new URL(raw, base)
      return ['https:', 'http:'].includes(url.protocol) ? url : undefined
    } catch { return undefined }
  }
  const site = webLink(profile.website, window.location.origin), cv = webLink(profile.cv, window.location.origin)
  const socials = (profile.socials ?? []).map(raw => webLink(raw)).filter((url): url is URL => !!url)
  return <div className="ag-artist-record">
    {profile.avatar && <img className="ag-portrait" src={profile.avatar} alt={profile.name}/>}
    <p className="ag-author">{curator ? 'Exhibition curator' : 'Exhibiting artist'}</p><h2>{profile.name}</h2>
    {profile.bio && <p className="ag-description">{profile.bio}</p>}
    <div className="ag-artist-links">
      {site && <a href={site.href} target="_blank" rel="noreferrer">Website <ArrowUpRight size={14}/></a>}
      {cv && <a href={cv.href} target="_blank" rel="noreferrer">Artist CV <ArrowUpRight size={14}/></a>}
      {socials.map(url => <a key={url.href} href={url.href} target="_blank" rel="noreferrer">{url.hostname.replace(/^www\./i, '')} <ArrowUpRight size={14}/></a>)}
      {profile.email && <a href={'mailto:' + profile.email}>Email artist <ArrowUpRight size={14}/></a>}
    </div>
  </div>
}

function WallLabelRecord({ text }: { text: string }) {
  return <article className="ag-label-reading"><p>{labelParagraphs(text).map((line, i) =>
    <Fragment key={i}><bdi className={'ag-print-' + line.role} dir={line.direction}>{line.text}</bdi>{line.separator}</Fragment>
  )}</p></article>
}

export default function Visit({ exhibition, onExit, onEnter }: VisitProps) {
  const [entered, setEntered] = useState(false), [panel, setPanel] = useState<'list' | 'work' | 'artist' | 'label' | null>(null)
  const [id, setId] = useState('')
  const [share, setShare] = useState<'copied' | 'manual' | null>(null)
  const url = new URL('/visit/' + encodeURIComponent(exhibition.id), location.origin).href
  async function copyLink() {
    try { await navigator.clipboard.writeText(url); setShare('copied') }
    catch { setShare('manual') }
  }
  useEffect(() => {
    if (share !== 'copied') return
    const timer = setTimeout(() => setShare(null), 2400)
    return () => clearTimeout(timer)
  }, [share])
  const dialog = useRef<HTMLDialogElement>(null), scene = useRef<HTMLDivElement>(null)
  const catalogueEntry = useRef<string | null>(null)
  const museum = getMuseumTemplate(exhibition.museumId)
  const curatedByMember = Boolean(museum && exhibition.artistId)
  const profileLabel = curatedByMember ? 'About the curator' : 'About the artist'
  const installed = museum ? museum.artworks : exhibition.artworks.filter(a => exhibition.placements.some(p => p.artworkId === a.id))
  const museumWork = museum?.artworks.find(work => work.id === id)
  const selected = museumWork || installed.find(a => a.id === id)
  const labels = exhibition.placements.filter(hasLabelText)
  const label = panel === 'label' && labels.find(p => p.id === id)
  const count = installed.length + (installed.length === 1 ? ' work' : ' works')
  const open = !!panel
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal()
    else if (!open && dialog.current?.open) dialog.current?.close()
  }, [open])
  useEffect(() => {
    if (panel === 'label') dialog.current?.querySelector<HTMLButtonElement>('.ag-close')?.focus()
    if (panel === 'list' && catalogueEntry.current !== null) {
      dialog.current?.querySelector<HTMLButtonElement>('[data-label-entry="' + CSS.escape(catalogueEntry.current) + '"]')?.focus()
      catalogueEntry.current = null
    }
  }, [panel])
  function closePanel() {
    if (panel === 'label' && catalogueEntry.current !== null) { setPanel('list'); return }
    setPanel(null)
    if (entered) requestAnimationFrame(() => scene.current?.querySelector<HTMLCanvasElement>('.ag-host:not([hidden]) canvas')?.focus({ preventScroll: true }))
  }
  function pick(workId: string) { setId(workId); setPanel('work') }
  function readLabel(placementId: string, fromCatalogue = false) {
    catalogueEntry.current = fromCatalogue ? placementId : null
    setId(placementId)
    setPanel('label')
  }
  return <main className={'ag-visit' + (entered ? ' ag-entered' : '') + (museum ? ' ag-museum' : '')} ref={scene}>
    {museum
      ? !entered && <img className="ag-museum-cover" src={museum.cover} alt=""/>
      : <GalleryScene mode="visit" roomVersion={exhibition.roomVersion} artworks={exhibition.artworks} placements={exhibition.placements} intro={!entered} paused={!entered || open} onPick={pick} onReadLabel={readLabel}/>}
    <div className="ag-topbar">
      <button className="ag-pill" onClick={onExit}><ArrowLeft size={17}/> Exit exhibition</button>
      <div className="ag-header-actions">
        {entered && museum && <a className="ag-pill ag-action" href={museum.url} target="_blank" rel="noreferrer" aria-label="Open museum tour in a new tab" title="Open museum tour in a new tab"><ArrowUpRight size={17}/></a>}
        {exhibition.artistProfile && <button className="ag-pill ag-action" aria-label={profileLabel} title={profileLabel} onClick={() => setPanel('artist')}><UserRound size={16}/></button>}
        {exhibition.status === 'published' && <button className="ag-pill ag-action" aria-label="Copy exhibition link" title="Copy exhibition link" onClick={copyLink}><Link2 size={16}/></button>}
        <button className="ag-pill" onClick={() => setPanel('list')}><BookOpen size={16}/> Works <span>{installed.length}</span></button></div>
    </div>
    {entered && museum && <MuseumTour title={museum.title} url={museum.url}/>}
    {share && <div className="ag-share" role="status">{share === 'copied' ? 'Exhibition link copied' : <><input aria-label="Exhibition link" value={url} readOnly autoFocus onFocus={e => e.currentTarget.select()}/><button aria-label="Close link" onClick={() => setShare(null)}><X size={14}/></button></>}</div>}
    {!entered ? <div className="ag-intro"><section className="ag-glass" aria-label="Exhibition introduction">
      <div className="ag-intro-title"><div className="ag-edition"><i/>{exhibition.status === 'draft' ? 'Exhibition preview' : 'Exhibition'}<span> / </span>{count}</div>
      <h1>{exhibition.title || 'Untitled exhibition'}</h1>
      <p className="ag-byline">{curatedByMember ? 'Curated by' : 'By'} {exhibition.artist || 'Independent artist'}</p></div>
      <div className="ag-intro-details">{exhibition.description && <p className="ag-intro-description">{exhibition.description}</p>}
      <button className="ag-enter" onClick={() => { setEntered(true); onEnter?.() }}>Enter gallery <ArrowRight size={17}/></button></div>
    </section></div> : !museum && <div className="ag-walk-help"><Hand size={15}/><span className="ag-mouse-help">Drag to look · WASD or arrows to move · Click a work or label</span><span className="ag-touch-help">Swipe to look · Tap a work or label</span></div>}
    <dialog ref={dialog} className="ag-dialog" aria-label={panel === 'label' ? 'Wall label' : panel === 'work' && selected ? selected.title : panel === 'artist' ? profileLabel : 'Exhibition works'} onCancel={e => { e.preventDefault(); closePanel() }} onClick={e => { if (e.target === e.currentTarget) closePanel() }}>
      {open && <div className="ag-dialog-body"><button className="ag-close" aria-label={panel === 'label' ? 'Close wall label' : 'Close artwork catalogue'} onClick={closePanel}><X size={19}/></button>
        {label ? <WallLabelRecord text={label.text}/> :
          panel === 'artist' && exhibition.artistProfile ? <ArtistRecord profile={exhibition.artistProfile} curator={curatedByMember}/> : panel === 'work' && selected ? <ArtRecord key={selected.id} art={selected} artist={museum?.artist || exhibition.artist} sourceUrl={museumWork?.sourceUrl} onBack={() => setPanel('list')}/> :
          <div className="ag-catalogue"><p className="ag-author">{exhibition.title}</p><h2>Exhibition works</h2>
            <div className="ag-catalogue-items">{installed.map(art => <button key={art.id} onClick={() => pick(art.id)}><img src={art.image} alt=""/><span><strong>{art.title}</strong><small>{art.texture || art.medium}</small></span><ArrowUpRight size={18}/></button>)}</div>
            {!installed.length && <p>No works have been installed yet.</p>}
            {!!labels.length && <section className="ag-catalogue-labels" aria-label="Wall labels"><h3>Wall labels</h3>
              {labels.map(p => <button key={p.id} data-label-entry={p.id} onClick={() => readLabel(p.id, true)}>
                <span dir="auto">{labelParagraphs(p.text).find(line => line.text.trim())?.text || p.text}</span><ArrowUpRight aria-hidden="true" size={16}/>
              </button>)}
            </section>}
          </div>}
      </div>}
    </dialog>
  </main>
}
