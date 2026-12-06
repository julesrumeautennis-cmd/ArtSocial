import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ArrowDownWideNarrow, ArrowLeft, ArrowRight, ArrowUpRight, Camera, Check, ChevronLeft, ChevronRight, Compass, Eye, FileText, Globe, House, Image as ImageIcon, Mail, Pencil, Plus, Search, UserRound, X } from 'lucide-react'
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
  const [index, setIndex] = useState(0)
  const available = entries.slice(0, 3)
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
      <button className="ad-button ad-lime" onClick={() => visit(show.id)}>Enter exhibition <ArrowUpRight size={17}/></button>
    </div>
    {available.length > 1 && <div className="ad-pager">
      <span><b>{String(current + 1).padStart(2, '0')}</b> / {String(available.length).padStart(2, '0')}</span>
      <button aria-label="Previous featured exhibition" onClick={() => setIndex((current + available.length - 1) % available.length)}><ChevronLeft/></button>
      <button aria-label="Next featured exhibition" onClick={() => setIndex((current + 1) % available.length)}><ChevronRight/></button>
    </div>}
  </section>
}

function ExhibitionCard({ show, rank, onOpen }: { show: Exhibition, rank?: number, onOpen: () => void }) {
  return <button className="ad-card" onClick={onOpen} aria-label={'Visit ' + show.title + ' by ' + show.artist}>
    <div className="ad-card-image"><Cover exhibition={show} showArtwork={!!rank}/>{rank && <span className="ad-rank">№ {String(rank).padStart(2, '0')}</span>}</div>
    <div className="ad-card-text"><h3>{show.title}</h3><ArrowUpRight size={19}/></div>
    <div className="ad-card-meta"><span>{show.artist}</span><span title={show.views.toLocaleString('en') + ' views'}><Eye size={14}/>{formatViews.format(show.views)} views</span></div>
  </button>
}

function Collection({ mine, onEdit, onVisit, canCreate, onCreate }: Pick<DashboardProps, 'mine' | 'onEdit' | 'onVisit' | 'onCreate' | 'canCreate'>) {
  const [filter, setFilter] = useState('all')
  const entries = mine.filter(show => filter === 'all' || show.status === filter).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return <section className="ad-section ad-collection">
    <div className="ad-section-head"><h2>Your exhibitions</h2><select aria-label="Filter your exhibitions" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All statuses</option><option value="draft">Drafts</option><option value="published">Published</option></select></div>
    {entries.length ? <div className="ad-list">{entries.map(show => <article className="ad-list-row" key={show.id}>
      <div className="ad-list-cover"><Cover exhibition={show}/></div>
      <div className="ad-list-info"><span className={'ad-status ' + show.status}>{show.status}</span><h3>{show.title}</h3></div>
      <div className="ad-row-actions">
        {show.status === 'published' && <button className="ad-link" onClick={() => onVisit(show.id)}>Visit <ArrowUpRight size={15}/></button>}
        {canCreate ? <button className="ad-button ad-outline" aria-label={'Edit ' + show.title} onClick={() => onEdit(show.id)}><Pencil size={14}/> Edit</button> : show.status === 'draft' && <small>Edit on desktop</small>}
      </div>
    </article>)}</div> : <div className="ad-empty"><h3>{filter === 'all' ? 'Your first exhibition starts here.' : 'No ' + (filter === 'draft' ? 'drafts' : 'published exhibitions') + ' yet.'}</h3>{canCreate ? <button className="ad-link" onClick={onCreate}>Create exhibition <Plus size={15}/></button> : <p>Create exhibitions on desktop.</p>}</div>}
  </section>
}

function Explore({ entries, visit }: { entries: Exhibition[], visit: DashboardProps['onVisit'] }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('trending')
  const term = query.trim().toLowerCase()
  const results = entries.filter(show => (show.title + ' ' + show.artist).toLowerCase().includes(term)).sort((a, b) => sort === 'trending' ? b.views - a.views : b.updatedAt.localeCompare(a.updatedAt))
  return <><div className="ad-pagehead"><p className="ad-eyebrow"><Compass size={14}/> Exhibition directory</p><h1>Explore exhibitions</h1></div>
    <div className="ad-tools"><label className="ad-search"><Search size={20}/><input type="search" placeholder="Search by title or artist" aria-label="Search by title or artist" value={query} onChange={e => setQuery(e.target.value)}/></label>
    <label className="ad-sort"><ArrowDownWideNarrow size={16}/><select aria-label="Sort exhibitions" value={sort} onChange={e => setSort(e.target.value)}><option value="trending">Most viewed</option><option value="recent">Recently updated</option></select></label></div>
    <p className="ad-count" role="status">{results.length} {results.length === 1 ? 'exhibition' : 'exhibitions'}</p>
    {results.length ? <div className="ad-grid">{results.map(show => <ExhibitionCard key={show.id} show={show} onOpen={() => visit(show.id)}/>)}</div> : <div className="ad-empty"><h3>{query ? 'No matching exhibitions.' : 'No exhibitions yet.'}</h3>{query && <button className="ad-link" onClick={() => setQuery('')}>Clear search <X size={15}/></button>}</div>}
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
    <label>Name<input required maxLength={140} value={info.name} onChange={e => update('name', e.target.value)}/></label>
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
  const [editing, setEditing] = useState(false)
  const { profile } = props
  return editing ? <ProfileEditor profile={profile} close={() => setEditing(false)} save={props.onProfileSave}/> : <>
    <section className="ad-profile"><Avatar profile={profile}/><div className="ad-profile-info"><p className="ad-eyebrow">Artist portfolio</p><h1>{profile.name}</h1>{profile.bio && <p className="ad-bio">{profile.bio}</p>}
    <div className="ad-social">{webLink(profile.website) && <a href={webLink(profile.website)} target="_blank" rel="noreferrer"><Globe/> Website</a>}{webLink(profile.cv) && <a href={webLink(profile.cv)} target="_blank" rel="noreferrer"><FileText/> CV</a>}{Array.from(new Set(profile.socials?.map(webLink))).filter((url): url is string => Boolean(url)).map(url => <a key={url} href={url} target="_blank" rel="noreferrer"><ArrowUpRight/>{new URL(url).hostname.replace(/^www\./, '')}</a>)}{profile.email && <a href={'mailto:' + profile.email}><Mail/> Email</a>}</div></div>
    <button className="ad-button ad-outline" onClick={() => setEditing(true)}><Pencil size={14}/> Edit profile</button></section><Collection {...props}/></>
}

export default function Dashboard(props: DashboardProps) {
  const { page, published, onVisit, onNavigate } = props
  const entries = published.filter(show => show.status === 'published')
  const trending = [...entries].sort((a, b) => b.views - a.views).slice(0, 3)
  function navigate(next: DashboardProps['page']) { onNavigate(next); window.scrollTo(0, 0) }
  return <div className="ad-dashboard">
    <header className="ad-header"><div className="ad-header-inner">
      <button className="ad-brand" aria-label="ArtSocial home" onClick={() => navigate('home')}><Brand/></button>
      <nav className="ad-nav" aria-label="Main navigation">{navigation.map(({ page: destination, label, icon: Icon }) => <button key={destination} aria-current={destination === page ? 'page' : undefined} onClick={() => navigate(destination)}><Icon size={16}/>{label}</button>)}</nav>
      {props.canCreate && <button className="ad-button ad-dark ad-create" onClick={props.onCreate}><Plus size={16}/>Create exhibition</button>}
    </div></header>
    <main className="ad-main" key={page}>{page === 'home' ? <>
      <Featured entries={entries} visit={onVisit}/>
      <section className="ad-section"><div className="ad-section-head"><div><p className="ad-eyebrow"><span className="ad-signal"><i/><i/><i/></span> Most viewed</p><h2>Trending exhibitions</h2></div><button className="ad-link" onClick={() => navigate('explore')}>Explore all <ArrowRight size={16}/></button></div>
      {trending.length ? <div className="ad-grid">{trending.map((show, i) => <ExhibitionCard key={show.id} show={show} rank={i+1} onOpen={() => onVisit(show.id)}/>)}</div> : <p className="ad-count">No exhibitions yet.</p>}</section>
      <Collection {...props}/>
    </> : page === 'explore' ? <Explore entries={entries} visit={onVisit}/> : <Portfolio {...props}/>}</main>
    <footer className="ad-footer"><span className="ad-brand"><Brand/></span><button className="ad-link" onClick={() => window.scrollTo({top:0, behavior:'smooth'})}>Back to top <ArrowLeft size={14} style={{transform:'rotate(90deg)'}}/></button></footer>
  </div>
}
