import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ArrowDownWideNarrow, ArrowRight, ArrowUpRight, Camera, Check, ChevronLeft, ChevronRight, Compass, Eye, FileText, Globe, House, Image as ImageIcon, Mail, Pencil, Plus, Search, UserRound, X } from 'lucide-react'
import type { DashboardProps, Exhibition, Profile } from '../core/types'
import { uploadAsset } from '../core/api'
import './dashboard.css'

const navigation = [
  { page: 'home', label: 'Home', icon: House },
  { page: 'explore', label: 'Explore', icon: Compass },
  { page: 'profile', label: 'Profile', icon: UserRound },
] as const

const formatViews = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()

function Brand() {
  return <><span className="ad-mark" aria-hidden="true"><i/><i/><i/></span><span>ArtSocial</span></>
}

function Cover({ exhibition, eager = false, showArtwork = false }: { exhibition: Exhibition, eager?: boolean, showArtwork?: boolean }) {
  const work = exhibition.artworks.find(art => art.image)
  const src = showArtwork && work ? work.image : exhibition.cover || work?.image
  return src ? <img className="ad-cover" src={src} alt="" loading={eager ? 'eager' : 'lazy'} /> : <span className="ad-cover ad-placeholder"><ImageIcon size={30} strokeWidth={1}/></span>
}

function Featured({ entries, visit }: { entries: Exhibition[], visit: DashboardProps['onVisit'] }) {
  const available = entries.slice(0, 3)
  const [index, setIndex] = useState(() => Math.max(0, available.findIndex(show => history.state?.dashboardView?.focus === 'featured-' + show.id)))
  if (!available.length) return <div className="ad-empty"><h1>The exhibition gallery</h1><p>Published exhibitions will appear here.</p></div>
  const current = index % available.length
  const show = available[current]
  const split = show.title.trim().lastIndexOf(' ')
  return <section className="ad-feature" aria-label="Featured exhibitions">
    <Cover exhibition={show} eager/>
    <div className="ad-shade"/>
    <span className="ad-feature-label"><span/> Featured exhibition</span>
    <div className="ad-feature-copy" aria-live="polite">
      <h1>{split < 0 ? show.title : <>{show.title.slice(0, split)} <em>{show.title.slice(split + 1)}</em></>}</h1>
      <div className="ad-feature-meta"><span>By {show.artist}</span><i/><span>{show.artworks.length} {show.artworks.length === 1 ? 'work' : 'works'}</span></div>
      <button className="ad-button ad-lime" data-return-key={'featured-' + show.id} onClick={() => visit(show.id)}>Enter exhibition <ArrowUpRight size={17}/></button>
    </div>
    {available.length > 1 && <div className="ad-pager">
      <span><b>{String(current + 1).padStart(2, '0')}</b> / {String(available.length).padStart(2, '0')}</span>
      <button aria-label="Previous featured exhibition" onClick={() => setIndex((current + available.length - 1) % available.length)}><ChevronLeft/></button>
      <button aria-label="Next featured exhibition" onClick={() => setIndex((current + 1) % available.length)}><ChevronRight/></button>
    </div>}
  </section>
}

function ExhibitionCard({ show, rank, onOpen }: { show: Exhibition, rank?: number, onOpen: () => void }) {
  const infoId = useId()
  return <article className="ad-card ad-visit-card">
    <div className="ad-card-image"><Cover exhibition={show} showArtwork={!!rank}/>{rank && <span className="ad-rank">№ {String(rank).padStart(2, '0')}</span>}</div>
    <div className="ad-card-text"><h3><button className="ad-card-trigger" data-return-key={'trending-' + show.id} aria-describedby={infoId} onClick={onOpen}><span className="ad-sr">Visit </span>{show.title}</button></h3><ArrowUpRight size={19}/></div>
    <div id={infoId} className="ad-card-meta"><span>{show.artist}</span><span title={show.views.toLocaleString('en') + ' views'}><Eye size={14}/>{formatViews.format(show.views)} views</span></div>
  </article>
}

function useGridColumns() {
  const [media] = useState(() => window.matchMedia('(max-width: 640px)'))
  const [columns, setColumns] = useState(media.matches ? 1 : 3)
  useEffect(() => {
    const update = () => setColumns(media.matches ? 1 : 3)
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [media])
  return columns
}

function ExploreCard({ show, visit, browseArtist, location, eager }: {
  show: Exhibition
  visit: DashboardProps['onVisit']
  eager: boolean
  location: 'explore' | 'profile'
  browseArtist?: (name: string) => void
}) {
  const work = show.artworks.find(art => art.image)
  const infoId = useId()
  const workId = useId()
  const Heading = location === 'explore' ? 'h2' : 'h3'
  return <article className="ad-explore-card">
    <div className="ad-card ad-visit-card">
      <div className="ad-card-image">
        {work ? <img className="ad-cover" src={work.image} alt="" loading={eager ? 'eager' : 'lazy'}/> : <Cover exhibition={show} eager={eager}/>}
      </div>
      {work && <p id={workId} className="ad-work-caption">{work.title}</p>}
      <div className="ad-card-text"><Heading><button className="ad-card-trigger" data-return-key={location + '-' + show.id} aria-describedby={work ? workId + ' ' + infoId : infoId} onClick={() => visit(show.id)}><span className="ad-sr">Visit </span>{show.title}</button></Heading><ArrowUpRight size={19}/></div>
    </div>
    <div id={infoId} className="ad-card-meta">
      {browseArtist
        ? <button className="ad-artist-link" aria-label={`Browse exhibitions by ${show.artist}`} onClick={() => browseArtist(show.artist)}>{show.artist}</button>
        : <span>{show.artist}</span>}
      <span title={show.views.toLocaleString('en') + ' views'}><Eye size={14}/>{formatViews.format(show.views)} views</span>
    </div>
  </article>
}

function Collection({ page, mine, onEdit, onVisit, canCreate }: Pick<DashboardProps, 'page' | 'mine' | 'onEdit' | 'onVisit' | 'canCreate'>) {
  const [filter, setFilter] = useState('all')
  const entries = mine.filter(show => filter === 'all' || show.status === filter).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return <section className="ad-section ad-collection">
    <div className="ad-section-head"><h2>Your exhibitions</h2><select aria-label="Filter your exhibitions" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All statuses</option><option value="draft">Drafts</option><option value="published">Published</option></select></div>
    {entries.length ? <div className="ad-list">{entries.map(show => <article className="ad-list-row" key={show.id}>
      <div className="ad-list-cover"><Cover exhibition={show}/></div>
      <div className="ad-list-info"><span className={'ad-status ' + show.status}>{show.status}</span><h3>{show.title}</h3></div>
      <div className="ad-row-actions">
        {show.status === 'published' && <button className="ad-link" data-return-key={page + '-visit-' + show.id} onClick={() => onVisit(show.id)}>Visit <ArrowUpRight size={15}/></button>}
        {canCreate ? <button className="ad-button ad-outline" data-return-key={page + '-edit-' + show.id} aria-label={'Edit ' + show.title} onClick={() => onEdit(show.id)}><Pencil size={14}/> Edit</button> : show.status === 'draft' && <small>Edit on desktop</small>}
      </div>
    </article>)}</div> : <div className="ad-empty"><h3>No {filter === 'draft' ? 'drafts' : 'published exhibitions'} yet.</h3><button className="ad-link" onClick={() => setFilter('all')}>Show all exhibitions <ArrowRight size={15}/></button></div>}

  </section>
}

function Explore({ entries, visit }: { entries: Exhibition[], visit: DashboardProps['onVisit'] }) {
  const columns = useGridColumns()
  const initial = new URLSearchParams(location.search)
  const [query, setQuery] = useState(initial.get('q') || '')
  const [artist, setArtist] = useState(initial.get('artist') || '')
  const [sort, setSort] = useState(initial.get('sort') === 'recent' ? 'recent' : 'trending')
  useLayoutEffect(() => {
    const url = new URL(location.href)
    for (const [key, value] of Object.entries({ q: query, artist, sort: sort === 'recent' ? sort : '' })) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url)
  }, [query, artist, sort])
  const search = useRef<HTMLInputElement>(null)
  const term = query.trim().toLowerCase()
  const artistKey = (name: string) => name.trim().toLowerCase()
  const artistCounts = new Map<string, number>()
  for (const show of entries) {
    const key = artistKey(show.artist)
    artistCounts.set(key, (artistCounts.get(key) ?? 0) + 1)
  }
  const results = entries
    .filter(show => !artist || artistKey(show.artist) === artistKey(artist))
    .filter(show => (show.title + ' ' + show.artist).toLowerCase().includes(term))
    .sort((a, b) => sort === 'trending' ? b.views - a.views : b.updatedAt.localeCompare(a.updatedAt))

  function browseArtist(name: string) {
    setArtist(name)
    setQuery('')
    search.current?.focus()
  }

  function clearArtist() {
    setArtist('')
    search.current?.focus()
  }

  return <><div className="ad-pagehead"><h1>Explore exhibitions</h1></div>
    <div className="ad-tools"><label className="ad-search"><Search size={20}/><input ref={search} type="search" placeholder="Search by title or artist" aria-label="Search by title or artist" value={query} onChange={e => setQuery(e.target.value)}/></label>
    <label className="ad-sort"><ArrowDownWideNarrow size={16}/><select aria-label="Sort exhibitions" value={sort} onChange={e => setSort(e.target.value)}><option value="trending">Most viewed</option><option value="recent">Recently updated</option></select></label></div>
    {artist && <button className="ad-button ad-outline ad-artist-filter" onClick={clearArtist} aria-label={`Clear artist filter for ${artist}`}>{artist}<X size={15}/></button>}
    <p className="ad-count" role="status">{results.length} {results.length === 1 ? 'exhibition' : 'exhibitions'}{artist && ` by ${artist}`}</p>
    {results.length ? <div className="ad-grid">{results.map((show, index) => <ExploreCard eager={index < columns} key={show.id} show={show} visit={visit} location="explore"
      browseArtist={!artist && (artistCounts.get(artistKey(show.artist)) ?? 0) > 1 ? browseArtist : undefined}/>)}</div>
      : <div className="ad-empty"><h2>{(term || artist) ? 'No matching exhibitions.' : 'No exhibitions yet.'}</h2>{term && <button className="ad-link" onClick={() => { setQuery(''); search.current?.focus() }}>Clear search <X size={15}/></button>}</div>}
  </>
}

function webLink(value?: string) {
  if (!value?.trim()) return undefined
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value.trim()) ? value.trim() : 'https://' + value.trim())
    return ['https:', 'http:'].includes(url.protocol) && !!url.hostname ? url.href : undefined
  } catch { return undefined }
}

async function uploadAvatar(source: string) {
  const image = new Image()
  image.src = source
  try { await image.decode() }
  catch { throw new Error('Choose a photo your browser can open.') }

  const canvas = document.createElement('canvas')
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  const size = Math.min(640, side)
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not prepare the profile photo.')
  context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', .85))
  if (!blob) throw new Error('Could not prepare the profile photo.')
  return uploadAsset(new File([blob], 'profile.webp', { type: blob.type }))
}

function ProfileEditor({ profile, save, close }: {profile: Profile, save: DashboardProps['onProfileSave'], close: () => void}) {
  const [info, setInfo] = useState(profile)
  const [socialText, setSocialText] = useState(profile.socials?.join('\n') || '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const update = (key: keyof Profile, value: string) => setInfo(old => ({ ...old, [key]: value }))
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    setLoading(true)
    setError('')
    const url = URL.createObjectURL(file)
    try { update('avatar', await uploadAvatar(url)) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not upload the profile photo.') }
    finally { URL.revokeObjectURL(url); setLoading(false) }
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    if (!info.name.trim() || info.name.trim().length > 140) { setError('Enter a name of up to 140 characters.'); return }
    if (info.bio.length > 3000) { setError('Keep your bio within 3,000 characters.'); return }
    const lines = socialText.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    if (lines.length > 4) { setError('Add up to four social links.'); return }
    const socials: string[] = []
    for (const line of lines) {
      const link = webLink(line)
      if (!link || link.length > 2000 || /\s/.test(line)) {
        setError('Enter one valid social profile URL per line, up to 2,000 characters each.')
        return
      }
      if (!socials.includes(link)) socials.push(link)
    }
    const website = webLink(info.website)
    const cv = webLink(info.cv)
    if ((info.website?.trim() && !website) || (info.cv?.trim() && !cv)) { setError('Enter a valid website or CV link.'); return }
    if ([website, cv].some(link => link && link.length > 2000)) { setError('Keep each link within 2,000 characters.'); return }
    setLoading(true)
    setError('')
    try {
      const avatar = info.avatar?.startsWith('data:image/') ? await uploadAvatar(info.avatar) : info.avatar
      save({ ...info, name: info.name.trim(), email: info.email?.trim(), cv, website, avatar, socials })
      close()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save the profile.')
      setLoading(false)
    }
  }
  return <form className="ad-form" onSubmit={submit}><div className="ad-section-head"><h2>Edit profile</h2><button type="button" className="ad-icon-btn" aria-label="Cancel profile editing" onClick={close}><X size={19}/></button></div>
    <div className="ad-photo-field"><Avatar profile={info}/><label className="ad-button ad-outline ad-upload"><Camera size={16}/> {loading ? 'Preparing photo…' : 'Change photo'}<input type="file" accept="image/*" disabled={loading} onChange={upload}/></label></div>
    <label>Name<input autoFocus required maxLength={140} value={info.name} onChange={e => update('name', e.target.value)}/></label>
    <label>Bio<textarea maxLength={3000} rows={4} value={info.bio} onChange={e => update('bio', e.target.value)}/></label>
    {(['website', 'cv', 'email'] as const).map(key => <label key={key}>{key === 'cv' ? 'CV link' : key === 'email' ? 'Contact email' : 'Website'}<input maxLength={key === 'email' ? 254 : 2000} type={key === 'email' ? 'email' : 'text'} value={info[key] || ''} onChange={e => update(key, e.target.value)}/></label>)}
    <label>Social links (up to four)<textarea rows={3} placeholder="One profile URL per line" value={socialText} onChange={e => setSocialText(e.target.value)}/></label>
    {error && <p role="alert">{error}</p>}<div className="ad-form-actions"><button type="submit" disabled={loading} className="ad-button ad-dark"><Check size={16}/> Save changes</button><button className="ad-link" type="button" onClick={close}>Cancel</button></div>
  </form>
}

function Avatar({profile}: {profile: Profile}) {
  return <span className="ad-avatar">{profile.avatar ? <img src={profile.avatar} alt=""/> : initials(profile.name) || <UserRound/>}</span>
}

function Portfolio(props: DashboardProps) {
  const columns = useGridColumns()
  const [editing, setEditing] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)
  useLayoutEffect(() => {
    if (!editing && wasEditing.current) editButton.current?.focus()
    wasEditing.current = editing
  }, [editing])
  const [manageOpen, setManageOpen] = useState(() => /^profile-(visit|edit)-/.test(history.state?.dashboardView?.focus || ''))
  const { profile } = props
  const owned = new Set(props.mine.map(item => item.id))
  const exhibitions = props.published.filter(item => owned.has(item.id) && item.status === 'published')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return editing ? <ProfileEditor profile={profile} close={() => setEditing(false)} save={props.onProfileSave}/> : <>
    <section className="ad-profile"><Avatar profile={profile}/><div className="ad-profile-info"><p className="ad-eyebrow">Artist portfolio</p><h1>{profile.name}</h1>{profile.bio && (profile.bio.length > 240 || profile.bio.split('\n').length > 3
      ? <details className="ad-biography"><summary>Artist biography</summary><p className="ad-bio">{profile.bio}</p></details>
      : <p className="ad-bio">{profile.bio}</p>)}
    <div className="ad-social">{webLink(profile.website) && <a href={webLink(profile.website)} target="_blank" rel="noreferrer"><Globe/> Website</a>}{webLink(profile.cv) && <a href={webLink(profile.cv)} target="_blank" rel="noreferrer"><FileText/> View CV</a>}{Array.from(new Set(profile.socials?.map(webLink))).filter((url): url is string => Boolean(url)).map(url => <a key={url} href={url} target="_blank" rel="noreferrer"><ArrowUpRight/>{new URL(url).hostname.replace(/^www\./, '')}</a>)}{profile.email && <a href={'mailto:' + profile.email}><Mail/> Email artist</a>}</div></div>
    <button ref={editButton} className="ad-button ad-outline" onClick={() => setEditing(true)}><Pencil size={14}/> Edit profile</button></section>
    <section className="ad-section ad-portfolio-works"><div className="ad-section-head"><h2>Published exhibitions</h2></div>
      {exhibitions.length ? <div className="ad-grid">{exhibitions.map((show, index) => <ExploreCard eager={index < columns} key={show.id} show={show} visit={props.onVisit} location="profile"/>)}</div>
        : <div className="ad-empty"><h3>No published exhibitions yet.</h3><p>{props.canCreate ? 'Publish an exhibition from your studio to show its work here.' : 'Publish from your studio on a computer to show your work here.'}</p></div>}
    </section>
    {props.mine.length > 0 && <details className="ad-manage" open={manageOpen} onToggle={e => setManageOpen(e.currentTarget.open)}><summary>Manage your exhibitions</summary><Collection {...props}/></details>}
  </>
}

export default function Dashboard(props: DashboardProps) {
  const { page, published, onVisit, onNavigate } = props
  const entries = published.filter(show => show.status === 'published')
  const draft = props.canCreate && props.mine.filter(item => item.status === 'draft').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const trending = [...entries].sort((a, b) => b.views - a.views).slice(0, 3)
  function navigate(next: DashboardProps['page']) { onNavigate(next); window.scrollTo(0, 0) }
  return <div className="ad-dashboard" id="gallery-top">
    <header className="ad-header"><div className="ad-header-inner">
      <span className="ad-brand"><Brand/></span>
      <nav className="ad-nav" aria-label="Main navigation"><ul>{navigation.map(({ page: destination, label, icon: Icon }) => <li key={destination}><button aria-current={destination === page ? 'page' : undefined} onClick={() => navigate(destination)}><Icon size={16}/>{label}</button></li>)}</ul></nav>
      {props.canCreate && <button className="ad-button ad-dark ad-create" data-return-key={page + '-create'} onClick={props.onCreate}><Plus size={16}/>Create exhibition</button>}
    </div></header>
    <main className="ad-main" key={page}>{page === 'home' ? <>
      {draft && <aside className="ad-resume" aria-label="Latest private draft">
        <Pencil size={18}/><div><small>Latest draft</small><strong>{draft.title}</strong></div>
        <button className="ad-button ad-dark" data-return-key={'resume-' + draft.id} onClick={() => props.onEdit(draft.id)}>Resume draft <ArrowRight size={15}/></button>
      </aside>}
      <Featured entries={entries} visit={onVisit}/>
      <section className="ad-section"><div className="ad-section-head"><div><h2>Trending exhibitions</h2></div><button className="ad-link" onClick={() => navigate('explore')}>Explore all <ArrowRight size={16}/></button></div>
      {trending.length ? <div className="ad-grid">{trending.map((show, i) => <ExhibitionCard key={show.id} show={show} rank={i+1} onOpen={() => onVisit(show.id)}/>)}</div> : <p className="ad-count">No exhibitions yet.</p>}</section>
      {props.mine.length > 0 && <Collection {...props}/>}
    </> : page === 'explore' ? <Explore entries={entries} visit={onVisit}/> : <Portfolio {...props}/>}</main>
    <footer className="ad-footer"><button className="ad-link" onClick={() => {
      document.querySelector<HTMLButtonElement>('.ad-nav [aria-current="page"]')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }}>Back to top ↑</button></footer>

  </div>
}
