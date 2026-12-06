import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Dashboard from './dashboard/Dashboard'
import { getExhibition, getPublished, publishExhibition, registerVisit } from './core/api'
import { editKey, getProfile, listMine, newDraft, saveMine, saveProfile } from './core/library'
import type { DashboardProps, Exhibition, Profile } from './core/types'

const Studio = lazy(() => import('./studio/Studio'))
const ArtistStorage = lazy(() => import('./studio/ArtistStorage'))
const Visit = lazy(() => import('./gallery/Visit'))
const desktopQuery = '(min-width: 900px) and (any-pointer: fine)'
const dashboardPaths = new Set(['/', '/explore', '/profile'])
const currentPath = () => location.pathname.replace(/\/$/, '') || '/'
const messageOf = (error: unknown) => error instanceof Error ? error.message : 'The gallery could not be reached.'

function Message({ title, detail, action, label }: { title: string; detail?: string; action?: () => void; label?: string }) {
  return <main className="app-message"><h1>{title}</h1>{detail && <p>{detail}</p>}{action && <button onClick={action}>{label}</button>}</main>
}
function PublicVisit({ id, onExit, onCount }: { id: string; onExit: () => void; onCount: (id: string, views: number) => void }) {
  const [exhibition, setExhibition] = useState<Exhibition>()
  const [error, setError] = useState('')
  const counted = useRef(false)
  useEffect(() => {
    if (exhibition) document.title = exhibition.title + ' · ArtSocial'
  }, [exhibition])
  useEffect(() => {
    let active = true
    getExhibition(id).then(show => { if (active) setExhibition(show) }).catch(e => { if (active) setError(messageOf(e)) })
    return () => { active = false }
  }, [id])
  const onEnter = useCallback(() => {
    if (counted.current) return
    counted.current = true
    registerVisit(id).then(data => onCount(id, data.views)).catch(() => { counted.current = false })
  }, [id, onCount])
  if (error) return <Message title="Exhibition unavailable" detail={error} action={onExit} label="Back to galleries" />
  if (!exhibition) return <Message title="Opening the gallery…" />
  return <Visit exhibition={exhibition} onEnter={onEnter} onExit={onExit} />
}

export default function App() {
  const [path, setPath] = useState(currentPath)
  const [mine, setMine] = useState(listMine)
  const [profile, setProfile] = useState(getProfile)
  const [published, setPublished] = useState<Exhibition[]>([])
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState('')
  const [canCreate, setCanCreate] = useState(() => window.matchMedia(desktopQuery).matches)
  const [reload, setReload] = useState(0)
  const restoreView = useRef(true)
  const dashboardReady = loaded || mine.length > 0
  useEffect(() => {
    const section = path.split('/')[1]
    const titles: Record<string, string> = { '': 'Home', explore: 'Explore', profile: 'Profile', studio: 'Artist studio', storage: 'Your Storage', visit: 'Exhibition' }
    document.title = (titles[section] || 'Page unavailable') + ' · ArtSocial'
  }, [path])
  useLayoutEffect(() => {
    if (!dashboardReady || !dashboardPaths.has(path) || !restoreView.current) return
    const saved = history.state?.dashboardView
    const trigger = typeof saved?.focus === 'string'
      ? document.querySelector<HTMLElement>('[data-return-key="' + CSS.escape(saved.focus) + '"]') : null
    if (saved && !loaded && !trigger) return
    restoreView.current = false
    trigger?.focus({ preventScroll: true })
    if (Number.isFinite(saved?.scroll)) window.scrollTo(0, saved.scroll)
  }, [dashboardReady, loaded, path])
  useEffect(() => {
    const m = window.matchMedia(desktopQuery)
    const resize = () => setCanCreate(m.matches)
    const pop = () => { restoreView.current = true; setPath(currentPath()) }
    const scrollBehavior = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const sync = () => { setMine(listMine()); setProfile(getProfile()) }
    window.addEventListener('popstate', pop)
    window.addEventListener('storage', sync)
    m.addEventListener('change', resize)
    return () => {
      history.scrollRestoration = scrollBehavior
      window.removeEventListener('popstate', pop); window.removeEventListener('storage', sync); m.removeEventListener('change', resize)
    }
  }, [])
  useEffect(() => {
    let stale = false
    getPublished().then(rows => { if (!stale) { setPublished(rows); setNotice('') } })
      .catch(err => { if (!stale) setNotice(messageOf(err)) })
      .finally(() => { if (!stale) setLoaded(true) })
    return () => { stale = true }
  }, [reload])
  const navigate = useCallback((url: string, replace = false) => {
    if (url === currentPath()) return
    const fromDashboard = dashboardPaths.has(currentPath())
    if (fromDashboard) {
      const trigger = document.activeElement?.closest<HTMLElement>('[data-return-key]')
      history.replaceState({ ...history.state, dashboardView: { scroll: window.scrollY, focus: trigger?.dataset.returnKey } }, '')
    }
    const workspace = url === '/storage' || url.startsWith('/visit/') || url.startsWith('/studio/')
    const next = { fromDashboard: workspace && (fromDashboard || (replace && history.state?.fromDashboard === true)),
      fromStorage: workspace && (currentPath() === '/storage' || (replace && history.state?.fromStorage === true)) }
    if (replace) history.replaceState(next, '', url)
    else history.pushState(next, '', url)
    restoreView.current = true
    setPath(url)
    window.scrollTo(0, 0)
  }, [])
  const exitWorkspace = useCallback(() => {
    if (history.state?.fromDashboard || history.state?.fromStorage) history.back()
    else navigate(currentPath() === '/storage' ? '/profile' : '/', true)
  }, [navigate])
  const edit = (id: string) => navigate('/studio/' + id)
  const visit = (id: string) => navigate('/visit/' + id)
  const persist = useCallback((item: Exhibition) => {
    const saved = { ...item, updatedAt: new Date().toISOString() }
    try { saveMine(saved) }
    catch { setNotice('This browser could not store the draft. Check the available storage before closing the studio.') }
    setMine(items => [saved, ...items.filter(other => other.id !== saved.id)])
  }, [])
  const onPublish = async (item: Exhibition) => {
    const publishedItem = await publishExhibition({ ...item, artistProfile: { ...profile, name: item.artist } }, editKey(item.id))
    persist({ ...item, status: 'published', cover: publishedItem.cover, views: publishedItem.views })
    setPublished(items => [publishedItem, ...items.filter(other => other.id !== item.id)])
    navigate('/visit/' + item.id, true)
  }
  const updateCount = useCallback((id: string, views: number) => {
    setPublished(items => items.map(item => item.id === id ? { ...item, views } : item))
  }, [])
  const updateProfile = (next: Profile) => {
    try { saveProfile(next); setProfile(next) }
    catch { setNotice('Your profile could not be saved in this browser.') }
  }
  const createExhibition = () => {
    const draft = newDraft(profile)
    persist(draft)
    edit(draft.id)
  }
  let content
  const [section, id] = path.split('/').slice(1)
  if (section === 'visit' && id) content = <PublicVisit key={id} id={id} onExit={exitWorkspace} onCount={updateCount} />
  else if (path === '/storage') content = <ArtistStorage exhibitions={mine} onSave={persist} onExit={exitWorkspace} onCreate={createExhibition} canEdit={canCreate}/>
  else if (section === 'studio' && id) {
    const draft = mine.find(item => item.id === id)
    if (!canCreate) content = <Message title="Visit on the go" detail="Open the studio on a computer to create and install your exhibition." action={exitWorkspace} label="Back to galleries" />
    else if (!draft) content = <Message title="Draft unavailable" detail="Open this draft in the browser where you created it." action={exitWorkspace} label="Back to galleries" />
    else content = <Studio key={id} exhibition={draft} onSave={persist} onPublish={onPublish} onExit={exitWorkspace} />
  } else if (section === '' || section === 'explore' || section === 'profile') {
    const page: DashboardProps['page'] = section || 'home'
    content = !loaded && !mine.length ? <Message title="Opening ArtSocial…" /> :
      <Dashboard page={page} mine={mine} published={published} profile={profile} canCreate={canCreate}
        onNavigate={page => navigate(page === 'home' ? '/' : '/' + page)}
        onCreate={createExhibition} onStorage={() => navigate('/storage')}
        onEdit={edit} onVisit={visit} onProfileSave={updateProfile} />
  } else content = <Message title="Page unavailable" action={exitWorkspace} label="Back to galleries" />
  return <><Suspense fallback={<Message title="Opening the gallery…" />}>{content}</Suspense>{notice && <div className="app-notice" role="alert">
    <span>{notice}</span><button onClick={() => { setNotice(''); setReload(n => n + 1) }}>Retry</button><button onClick={() => setNotice('')} aria-label="Dismiss">×</button>
  </div>}</>
}
