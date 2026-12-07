import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Archive, ArrowDownWideNarrow, ArrowRight, ArrowUpRight, Camera, Check, Compass, Eye, FileText, Globe, House, Image as ImageIcon, Mail, MessageCircle, Pencil, Plus, Search, Trophy, UserRound, UsersRound, X } from 'lucide-react'
import type { DashboardProps, Exhibition, Profile } from '../core/types'
import { getMuseumTemplate } from '../core/museums'
import { uploadAsset } from '../core/api'
import './dashboard.css'

const navigation = [
  { page: 'home', label: 'Home', icon: House },
  { page: 'explore', label: 'Explore', icon: Compass },
  { page: 'messages', label: 'Messages', icon: MessageCircle },
  { page: 'profile', label: 'Profile', icon: UserRound },
] as const

const formatViews = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()

function Brand() {
  return <><span className="ad-mark" aria-hidden="true"><i/><i/><i/></span><span>ArtSocial</span></>
}

function Cover({ exhibition, eager = false }: { exhibition: Exhibition, eager?: boolean }) {
  const work = exhibition.artworks.find(art => art.image)
  const src = exhibition.cover || work?.image
  return src ? <img className="ad-cover" src={src} alt="" loading={eager ? 'eager' : 'lazy'} /> : <span className="ad-cover ad-placeholder"><ImageIcon size={30} strokeWidth={1}/></span>
}

const byViews = (a: Exhibition, b: Exhibition) => b.views - a.views || b.updatedAt.localeCompare(a.updatedAt)

function Views({ count }: { count: number }) {
  return <span title={count.toLocaleString('en') + ' views'}><Eye size={15} aria-hidden="true"/>{formatViews.format(count)} {count === 1 ? 'view' : 'views'}</span>
}

function Trending({ entries, visit }: { entries: Exhibition[], visit: DashboardProps['onVisit'] }) {
  return <section className="ad-trending" aria-labelledby="ad-home-heading">
    <div className="ad-pagehead ad-home-head"><h1 id="ad-home-heading">Trending exhibitions</h1><p>Most visited</p></div>
    {entries.length ? <div className="ad-trending-list">{[...entries].sort(byViews).map((show, index) => <article className="ad-feature ad-visit-card" key={show.id}>
      <Cover exhibition={show} eager={index === 0}/>
      <div className="ad-shade"/>
      <div className="ad-feature-copy">
        <h2><button className="ad-card-trigger" data-return-key={'home-' + show.id} onClick={event => {
          event.currentTarget.focus({ preventScroll: true })
          visit(show.id)
        }} aria-label={'Enter exhibition ' + show.title}>{show.title}</button></h2>
        <p className="ad-feature-artist">{show.artist}</p>
        <div className="ad-feature-meta"><span>{show.artworks.length} {show.artworks.length === 1 ? 'artwork' : 'artworks'}</span><Views count={show.views}/></div>
      </div>
      <span className="ad-feature-enter" aria-hidden="true"><span>Enter exhibition</span><ArrowUpRight size={24}/></span>
    </article>)}</div> : <div className="ad-empty"><h2>No published exhibitions yet.</h2></div>}
  </section>
}

function ExploreCard({ show, visit, browseArtist, eager, featuredWorkId }: {
  show: Exhibition
  visit: DashboardProps['onVisit']
  eager: boolean
  featuredWorkId?: string
  browseArtist?: (name: string) => void
}) {
  const work = show.artworks.find(art => art.id === featuredWorkId && art.image) ?? show.artworks.find(art => art.image)
  const venue = getMuseumTemplate(show.museumId)?.venue
  const infoId = useId()
  const workId = useId()
  return <article className="ad-explore-card">
    <div className="ad-card ad-visit-card">
      <div className="ad-card-image">
        {work ? <img className="ad-cover" src={work.image} alt="" loading={eager ? 'eager' : 'lazy'}/> : <Cover exhibition={show} eager={eager}/>}
      </div>
      {work && <p id={workId} className="ad-work-caption">{work.title}</p>}
      <div className="ad-card-text"><h3><button className="ad-card-trigger" data-return-key={'explore-' + show.id} aria-describedby={work ? workId + ' ' + infoId : infoId} onClick={event => {
        event.currentTarget.focus({ preventScroll: true })
        visit(show.id)
      }}><span className="ad-sr">Visit </span>{show.title}</button></h3><ArrowUpRight size={19}/></div>
    </div>
    <div id={infoId} className="ad-card-meta">
      {browseArtist
        ? <button className="ad-artist-link" aria-label={`Browse exhibitions by ${show.artist}`} onClick={() => browseArtist(show.artist)}>{show.artist}</button>
        : <span>{show.artist}</span>}
      {venue && <span>{venue}</span>}
      <Views count={show.views}/>
    </div>
  </article>
}

function Collection({ page, mine, onEdit, onVisit, canCreate }: Pick<DashboardProps, 'page' | 'mine' | 'onEdit' | 'onVisit' | 'canCreate'>) {
  const [filter, setFilter] = useState<'all' | Exhibition['status']>('all')
  const entries = mine.filter(show => filter === 'all' || show.status === filter).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const emptyMessage = { all: 'No exhibitions yet.', draft: 'No drafts yet.', published: 'No published exhibitions yet.' }
  return <section className="ad-section ad-collection">
    <div className="ad-section-head">
      <h2>{page === 'profile' ? 'Manage your exhibitions' : 'Your exhibitions'}</h2>
      {mine.length > 0 && <select aria-label="Filter your exhibitions" value={filter} onChange={e => setFilter(e.target.value as typeof filter)}>
        <option value="all">All statuses</option><option value="draft">Drafts</option><option value="published">Published</option>
      </select>}
    </div>
    {entries.length ? <div className="ad-list">{entries.map(show => <article className="ad-list-row" key={show.id}>
      <div className="ad-list-cover"><Cover exhibition={show}/></div>
      <div className="ad-list-info"><span className={'ad-status ' + show.status}>{show.status}</span><h3>{show.title}</h3></div>
      <div className="ad-row-actions">
        {show.status === 'published' && <button className="ad-link" data-return-key={page + '-visit-' + show.id} onClick={() => onVisit(show.id)}>Visit <ArrowUpRight size={15}/></button>}
        {canCreate ? <button className="ad-button ad-outline" data-return-key={page + '-edit-' + show.id} aria-label={'Edit ' + show.title} onClick={() => onEdit(show.id)}><Pencil size={14}/> Edit</button> : show.status === 'draft' && <small>Edit on desktop</small>}
      </div>
    </article>)}</div> : <div className="ad-empty">
      <h3>{emptyMessage[filter]}</h3>
      {filter !== 'all' && <button className="ad-link" onClick={() => setFilter('all')}>Show all exhibitions <ArrowRight size={15}/></button>}
    </div>}
  </section>
}

const curatedStyles: { id: string, name: string, works: Record<string, string> }[] = [
  { id: 'impressionism', name: 'Impressionism', works: { 'the-shape-of-light': '14620', 'les-nympheas': 'setting-sun' } },
  { id: 'maritime-art', name: 'Maritime art', works: { 'after-the-tide': '25865' } },
  { id: 'still-life', name: 'Still life', works: { 'studies-in-stillness': '111436' } },
  { id: 'early-photography', name: 'Early photography', works: { 'after-the-tide': '36848' } },
]

const searchKey = (text: string) => text.trim().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '').toLowerCase()

function Explore({ entries, visit }: { entries: Exhibition[], visit: DashboardProps['onVisit'] }) {
  const initial = new URLSearchParams(location.search)
  const [query, setQuery] = useState(initial.get('q') || '')
  const [artist, setArtist] = useState(initial.get('artist') || '')
  const [sort, setSort] = useState(initial.get('sort') === 'recent' ? 'recent' : 'trending')
  const [styleId, setStyle] = useState<string>(() => curatedStyles.find(style => style.id === initial.get('style'))?.id ?? '')
  const styles = curatedStyles.flatMap(style => {
    const show = Object.keys(style.works).map(id => entries.find(item => item.id === id)).find(Boolean)
    const artwork = show?.artworks.find(work => work.id === style.works[show.id])
    return artwork?.image ? [{ ...style, image: artwork.image }] : []
  })
  const style = styles.find(item => item.id === styleId)
  const search = useRef<HTMLInputElement>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const focusResults = useRef(false)
  useLayoutEffect(() => {
    const url = new URL(location.href)
    for (const [key, value] of Object.entries({ q: query, artist, style: styleId, sort: sort === 'recent' ? sort : '' })) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url)
    if (focusResults.current && resultsHeading.current) {
      focusResults.current = false
      resultsHeading.current.focus()
    }
  }, [query, artist, sort, styleId])
  const term = searchKey(query)
  const hasFilter = Boolean(term || artist || style)
  const artistKey = (name: string) => name.trim().toLowerCase()
  const artistCounts = new Map<string, number>()
  for (const show of entries) {
    const key = artistKey(show.artist)
    artistCounts.set(key, (artistCounts.get(key) ?? 0) + 1)
  }
  const results = !hasFilter ? [] : entries
    .filter(show => !style || Object.hasOwn(style.works, show.museumId ?? show.id))
    .filter(show => !artist || artistKey(show.artist) === artistKey(artist))
    .filter(show => searchKey([show.title, show.artist, getMuseumTemplate(show.museumId)?.venue].join(' ')).includes(term))
    .sort(sort === 'trending' ? byViews : (a, b) => b.updatedAt.localeCompare(a.updatedAt))

  function browseArtist(name: string) {
    setArtist(name)
    setQuery('')
    setStyle('')
    search.current?.focus()
  }

  function browseStyle(id: string) {
    setStyle(id)
    setQuery('')
    setArtist('')
    if (!id) search.current?.focus()
    else if (id === styleId) resultsHeading.current?.focus()
    else focusResults.current = true
  }

  return <>
    <div className="ad-pagehead ad-explore-head"><h1>Explore exhibitions</h1>
      <label className="ad-search"><Search size={20} aria-hidden="true"/><input ref={search} type="search" placeholder="Search by title, artist or museum" aria-label="Search by title, artist or museum" value={query} onChange={e => {
        setQuery(e.target.value)
        setStyle('')
        setArtist('')
      }}/></label>
    </div>
    {!term && !artist && styles.length > 0 && <section className="ad-section ad-styles">
      <div className="ad-section-head"><h2>Browse by style</h2></div>
      <div className="ad-style-grid">{styles.map(item => <article className="ad-style-card ad-visit-card" key={item.id}>
        <img src={item.image} className="ad-cover" loading="lazy" alt=""/>
        <div className="ad-style-copy"><h3><button className="ad-card-trigger" aria-pressed={styleId === item.id} onClick={() => browseStyle(item.id)}>{item.name}</button></h3></div>
        <ArrowUpRight size={22} aria-hidden="true"/>
      </article>)}</div>
    </section>}
    {hasFilter && <section className="ad-section ad-explore-results" aria-labelledby="ad-explore-heading">
      <div className="ad-section-head"><h2 id="ad-explore-heading" tabIndex={-1} ref={resultsHeading}>{style?.name || 'Search results'}</h2>
        <label className="ad-sort"><ArrowDownWideNarrow size={17} aria-hidden="true"/><select aria-label="Sort exhibitions" value={sort} onChange={e => setSort(e.target.value)}><option value="trending">Most viewed</option><option value="recent">Recently updated</option></select></label>
      </div>
      {style && <button className="ad-button ad-outline ad-artist-filter" onClick={() => browseStyle('')}>Clear style filter<X size={15}/></button>}
      {artist && <button className="ad-button ad-outline ad-artist-filter" onClick={() => { setArtist(''); search.current?.focus() }} aria-label={`Clear artist filter for ${artist}`}>{artist}<X size={15}/></button>}
      <p className="ad-count" role="status">{results.length} {results.length === 1 ? 'exhibition' : 'exhibitions'}{artist && ` by ${artist}`}</p>
      {results.length ? <div className="ad-grid">{results.map((show, index) => <ExploreCard eager={index < 2} key={show.id} show={show} visit={visit} featuredWorkId={style?.works[show.museumId ?? show.id]}
        browseArtist={!artist && (artistCounts.get(artistKey(show.artist)) ?? 0) > 1 ? browseArtist : undefined}/>)}</div>
        : <div className="ad-empty"><h3>{(term || artist) ? 'No matching exhibitions.' : 'No exhibitions yet.'}</h3>{term && <button className="ad-link" onClick={() => { setQuery(''); search.current?.focus() }}>Clear search <X size={15}/></button>}</div>}
    </section>}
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
  return uploadAsset(new File([blob], 'profile.webp', { type: blob.type }), true)
}

function ProfileEditor({ profile, save, close }: {profile: Profile, save: DashboardProps['onProfileSave'], close: () => void}) {
  const [info, setInfo] = useState(profile)
  const [socialText, setSocialText] = useState(profile.socials?.join('\n') || '')
  const [error, setError] = useState('')
  const [preparingPhoto, setPreparingPhoto] = useState(false)
  const [saving, setSaving] = useState(false)
  const pending = preparingPhoto || saving
  const update = (key: keyof Profile, value: string) => setInfo(old => ({ ...old, [key]: value }))
  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    setPreparingPhoto(true)
    setError('')
    const url = URL.createObjectURL(file)
    try { update('avatar', await uploadAvatar(url)) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not upload the profile photo.') }
    finally { URL.revokeObjectURL(url); setPreparingPhoto(false) }
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending) return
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
    setSaving(true)
    setError('')
    try {
      const avatar = info.avatar?.startsWith('data:image/') ? await uploadAvatar(info.avatar) : info.avatar
      await save({ ...info, name: info.name.trim(), email: info.email?.trim(), cv, website, avatar, socials })
      close()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save the profile.')
      setSaving(false)
    }
  }
  return <form className="ad-form" onSubmit={submit}><div className="ad-section-head"><h2>Edit profile</h2><button type="button" className="ad-icon-btn" aria-label="Cancel profile editing" disabled={saving} onClick={close}><X size={19}/></button></div>
    <div className="ad-photo-field"><Avatar profile={info}/><label className="ad-button ad-outline ad-upload"><Camera size={16}/> {preparingPhoto ? 'Preparing photo…' : 'Change photo'}<input type="file" accept="image/*" disabled={pending} onChange={upload}/></label></div>
    <label>Name<input autoFocus required maxLength={140} value={info.name} onChange={e => update('name', e.target.value)}/></label>
    <label>Bio<textarea maxLength={3000} rows={4} value={info.bio} onChange={e => update('bio', e.target.value)}/></label>
    {(['website', 'cv', 'email'] as const).map(key => <label key={key}>{key === 'cv' ? 'CV link' : key === 'email' ? 'Contact email' : 'Website'}<input maxLength={key === 'email' ? 254 : 2000} type={key === 'email' ? 'email' : 'text'} value={info[key] || ''} onChange={e => update(key, e.target.value)}/></label>)}
    <label>Social links (up to four)<textarea rows={3} placeholder="One profile URL per line" value={socialText} onChange={e => setSocialText(e.target.value)}/></label>
    {error && <p role="alert">{error}</p>}<div className="ad-form-actions"><button type="submit" disabled={pending} className="ad-button ad-dark"><Check size={16}/> {saving ? 'Saving changes…' : 'Save changes'}</button><button className="ad-link" type="button" disabled={saving} onClick={close}>Cancel</button></div>
  </form>
}

function Avatar({profile}: {profile: Profile}) {
  return <span className="ad-avatar">{profile.avatar ? <img src={profile.avatar} alt=""/> : initials(profile.name) || <UserRound/>}</span>
}

function PublishedArtworks({ exhibitions, visit }: { exhibitions: Exhibition[], visit: DashboardProps['onVisit'] }) {
  const artworks = new Map(exhibitions.flatMap(show => show.artworks.map(work => [
    JSON.stringify([show.id, work.id]),
    { show, work },
  ] as const)))
  return <section className="ad-section ad-portfolio-works">
    <div className="ad-section-head"><h2>Published artworks</h2></div>
    {artworks.size ? <div className="ad-artwork-grid">{Array.from(artworks, ([key, { show, work }]) => <article className="ad-explore-card ad-visit-card" key={key}>
      <div className="ad-card-image">
        {work.image ? <img className="ad-cover" src={work.image} alt="" loading="lazy"/>
          : <span className="ad-cover ad-placeholder"><ImageIcon size={30} strokeWidth={1}/></span>}
      </div>
      <div className="ad-card-text"><h3><button className="ad-card-trigger" aria-label={`View ${work.title} in ${show.title}`} data-return-key={'profile-work-' + show.id + '-' + work.id} onClick={event => {
        event.currentTarget.focus({ preventScroll: true })
        visit(show.id)
      }}>{work.title}</button></h3><ArrowUpRight size={19}/></div>
      <p className="ad-work-caption">{show.title}</p>
    </article>)}</div> : <div className="ad-empty"><h3>No published artworks yet.</h3></div>}
  </section>
}

function Portfolio(props: DashboardProps) {
  const [editing, setEditing] = useState(false)
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)
  useLayoutEffect(() => {
    if (!editing && wasEditing.current) editButton.current?.focus()
    wasEditing.current = editing
  }, [editing])
  const { profile, profileStats, onSignIn, onSignOut, artistId } = props
  const works = props.mine.filter(show => !show.museumId).flatMap(show => show.artworks)
  const draft = props.mine.filter(item => item.status === 'draft').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const owned = new Set(props.mine.map(item => item.id))
  const exhibitions = props.published.filter(item => item.status === 'published' &&
    (owned.has(item.id) || (artistId && item.artistId === artistId)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  if (onSignIn && !artistId) return <section className="ad-empty ad-guest-profile">
    <h1>Your artist profile</h1><p>Sign in to manage your portfolio and exhibitions.</p>
    <button className="ad-button ad-dark" onClick={onSignIn}>Sign in <ArrowRight size={16}/></button>
  </section>
  return editing ? <ProfileEditor profile={profile} close={() => setEditing(false)} save={props.onProfileSave}/> : <>
    <section className="ad-profile">
      <Avatar profile={profile}/>
      <div className="ad-profile-info">
        <h1>{profile.name}</h1>
        {profileStats && <dl className="ad-profile-stats">
          <div><dt><UsersRound size={15} aria-hidden="true"/> Followers</dt><dd>{profileStats.followers.toLocaleString('en')}</dd></div>
          <div><dt><Eye size={15} aria-hidden="true"/> Exhibition views</dt><dd>{profileStats.views.toLocaleString('en')}</dd></div>
          <div><dt><Trophy size={15} aria-hidden="true"/> Rank by views</dt><dd>{profileStats.rank === null ? 'Unranked' : '#' + profileStats.rank.toLocaleString('en')}</dd></div>
        </dl>}
        {profile.bio && (profile.bio.length > 240 || profile.bio.split('\n').length > 3
          ? <details className="ad-biography"><summary>Artist biography</summary><p className="ad-bio">{profile.bio}</p></details>
          : <p className="ad-bio">{profile.bio}</p>)}
        <div className="ad-social">
          {webLink(profile.website) && <a href={webLink(profile.website)} target="_blank" rel="noreferrer"><Globe/> Website</a>}
          {webLink(profile.cv) && <a href={webLink(profile.cv)} target="_blank" rel="noreferrer"><FileText/> View CV</a>}
          {Array.from(new Set(profile.socials?.map(webLink))).filter((url): url is string => Boolean(url)).map(url => <a key={url} href={url} target="_blank" rel="noreferrer"><ArrowUpRight/>{new URL(url).hostname.replace(/^www\./, '')}</a>)}
          {profile.email && <a href={'mailto:' + profile.email}><Mail/> Email artist</a>}
        </div>
      </div>
      <div className="ad-account-actions">
        <button ref={editButton} className="ad-button ad-outline" onClick={() => setEditing(true)}><Pencil size={14}/> Edit profile</button>
        {onSignOut && <button className="ad-link" onClick={onSignOut}>Sign out</button>}
      </div>
    </section>
    <div className="ad-profile-tools">
      <button className="ad-studio-tile ad-storage-door" data-return-key="profile-storage" onClick={props.onStorage} aria-label="Your Storage" aria-describedby="ad-storage-count">
        <Archive size={26} strokeWidth={1.5} aria-hidden="true"/>
        <span><strong>Your Storage</strong><small id="ad-storage-count">{works.length} {works.length === 1 ? 'private artwork' : 'private artworks'}</small></span>
        <ArrowUpRight size={20} aria-hidden="true"/>
      </button>
      {props.canCreate ? <button className="ad-studio-tile ad-studio-door" data-return-key="profile-studio" onClick={draft ? () => props.onEdit(draft.id) : props.onCreate}>
        <Plus size={28} strokeWidth={1.5} aria-hidden="true"/>
        <span><strong>Publish an exhibition</strong><small>{draft ? 'Continue your latest draft' : 'Open the artist studio'}</small></span>
        <ArrowUpRight size={20} aria-hidden="true"/>
      </button> : <div className="ad-studio-tile ad-studio-door">
        <Plus size={28} strokeWidth={1.5} aria-hidden="true"/>
        <span><strong>Publish an exhibition</strong><small>Open the studio on desktop</small></span>
      </div>}
    </div>
    <Collection {...props}/>
    {props.accountSettings}
    <PublishedArtworks exhibitions={exhibitions.filter(show => !show.museumId)} visit={props.onVisit}/>
  </>
}

export default function Dashboard(props: DashboardProps) {
  const { page, published, onVisit, onNavigate } = props
  const entries = published.filter(show => show.status === 'published')
  const draft = props.canCreate && props.mine.filter(item => item.status === 'draft').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  function navigate(next: DashboardProps['page']) { onNavigate(next); window.scrollTo(0, 0) }
  return <div className="ad-dashboard" id="gallery-top">
    <header className="ad-header"><div className="ad-header-inner">
      <button className="ad-brand" onClick={() => navigate('home')}><Brand/></button>
      <nav className="ad-nav" aria-label="Main navigation"><ul>{navigation.map(({ page: destination, label, icon: Icon }) => <li key={destination}><button aria-current={destination === page ? 'page' : undefined} onClick={() => navigate(destination)}><Icon size={17} aria-hidden="true"/>{label}</button></li>)}</ul></nav>
      {props.canCreate && <button className="ad-button ad-dark ad-create" data-return-key={page + '-create'} onClick={props.onCreate}><Plus size={16}/>Create exhibition</button>}
    </div></header>
    <main className="ad-main" key={page}>{page === 'home' ? <>
      {draft && <aside className="ad-resume" aria-label="Latest private draft">
        <Pencil size={18}/><div><small>Latest draft</small><strong>{draft.title}</strong></div>
        <button className="ad-button ad-dark" data-return-key={'resume-' + draft.id} onClick={() => props.onEdit(draft.id)}>Resume draft <ArrowRight size={15}/></button>
      </aside>}
      <Trending entries={entries} visit={onVisit}/>
      {props.mine.length > 0 && <Collection {...props}/>}
      <div className="ad-discover-link"><button className="ad-link" onClick={() => navigate('explore')}>Explore all exhibitions <ArrowRight size={16}/></button></div>
    </> : page === 'explore' ? <Explore entries={entries} visit={onVisit}/> : page === 'messages' ? props.messages : <Portfolio {...props}/>}</main>
    <footer className="ad-footer"><button className="ad-link" onClick={() => {
      document.querySelector<HTMLButtonElement>('.ad-nav [aria-current="page"]')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }}>Back to top ↑</button></footer>
  </div>
}
