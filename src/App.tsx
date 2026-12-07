import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Dashboard from './dashboard/Dashboard'
import { getExhibition, getPublished, publishExhibition, registerVisit } from './core/api'
import { editKey, hasLegacyDrafts, listMine, newDraft, recoverLegacyDrafts } from './core/library'
import { useWorkspace } from './core/useWorkspace'
import { signOut, useAccount } from './social/client'
import { AuthForm, Messages, PasswordChange } from './social/Social'
import type { DashboardProps, Exhibition } from './core/types'

const Studio = lazy(() => import('./studio/Studio'))
const ArtistStorage = lazy(() => import('./studio/ArtistStorage'))
const Visit = lazy(() => import('./gallery/Visit'))
const desktopQuery = '(min-width: 900px) and (any-pointer: fine)'
const dashboardPaths = new Set(['/', '/explore', '/profile', '/messages'])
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
  const { user, loading } = useAccount()
  if (loading) return <Message title="Opening ArtSocial…" />
  return <AccountApp key={user?.id || 'guest'} owner={user?.id} />
}
function AccountApp({ owner }: { owner?: string }) {
  const [path, setPath] = useState(currentPath)
  const [published, setPublished] = useState<Exhibition[]>([])
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState('')
  const { mine, profile, followers, loaded: workspaceReady, persist, updateProfile, retry, flush } = useWorkspace(owner, setNotice)
  useEffect(() => {
    if (path === '/profile') retry()
  }, [path, retry])
  const [legacy, setLegacy] = useState(() => Boolean(owner && hasLegacyDrafts()))
  const [canCreate, setCanCreate] = useState(() => window.matchMedia(desktopQuery).matches)
  const [reload, setReload] = useState(0)
  const restoreView = useRef(true)
  const dashboardReady = loaded || mine.length > 0
  useEffect(() => {
    const section = path.split('/')[1]
    const titles: Record<string, string> = { '': 'Home', explore: 'Explore', profile: 'Profile', auth: 'Sign in', messages: 'Messages', create: 'Create exhibition', studio: 'Artist studio', storage: 'Your Storage', visit: 'Exhibition' }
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
    window.addEventListener('popstate', pop)
    m.addEventListener('change', resize)
    return () => {
      history.scrollRestoration = scrollBehavior
      window.removeEventListener('popstate', pop); m.removeEventListener('change', resize)
    }
  }, [])
  useEffect(() => {
    let stale = false
    getPublished().then(rows => { if (!stale) { setPublished(rows) } })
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
    const workspace = url === '/create' || url === '/storage' || url.startsWith('/visit/') || url.startsWith('/studio/')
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
  const onPublish = async (item: Exhibition) => {
    if (!owner) throw new Error('Sign in to publish your exhibition.')
    const publishedItem = await publishExhibition({ ...item, artistProfile: { ...profile, name: item.artist } }, editKey(owner, item.id))
    persist({ ...item, status: 'published', cover: publishedItem.cover, views: publishedItem.views })
    setPublished(items => [publishedItem, ...items.filter(other => other.id !== item.id)])
    navigate('/visit/' + item.id, true)
  }
  const updateCount = useCallback((id: string, views: number) => {
    setPublished(items => items.map(item => item.id === id ? { ...item, views } : item))
  }, [])
  async function leaveAccount() {
    try { await flush() } catch { /* Pending drafts remain cached privately for the next session. */ }
    try { await signOut() } catch (error) { setNotice(messageOf(error)) }
  }
  const createExhibition = () => navigate('/create')
  useEffect(() => {
    if (path === '/auth' && owner) navigate('/', true)
    if (path !== '/create' || !owner || !workspaceReady || !canCreate) return
    const draft = newDraft(owner, profile)
    persist(draft)
    navigate('/studio/' + draft.id, true)
  }, [path, owner, workspaceReady, canCreate, profile, navigate, persist])
  function recover() {
    if (!owner) return
    try {
      const previous = new Set(mine.map(item => item.id))
      recoverLegacyDrafts(owner)
      for (const item of listMine(owner)) if (!previous.has(item.id)) persist(item)
      setLegacy(hasLegacyDrafts())
    } catch { setNotice('This browser could not recover your drafts. Check the available storage and retry.') }
  }
  const totals = new Map<string, number>()
  for (const show of published) if (show.artistId) totals.set(show.artistId, (totals.get(show.artistId) || 0) + show.views)
  const views = owner ? (totals.get(owner) || 0) : 0
  const rank = owner && totals.has(owner) ? 1 + [...totals.values()].filter(total => total > views).length : null
  const auth = <main className="app-auth"><button className="app-auth-home" onClick={() => navigate('/')}>Back to galleries</button><AuthForm /></main>
  let content
  const [section, id] = path.split('/').slice(1)
  if (section === 'visit' && id) content = <PublicVisit key={id} id={id} onExit={exitWorkspace} onCount={updateCount} />
  else if (path === '/auth' || (!owner && (['profile', 'storage', 'studio', 'create', 'messages'].includes(section)))) content = auth
  else if (path === '/create' || (owner && !workspaceReady && (section === 'studio' || section === 'storage'))) {
    content = !canCreate && path === '/create' ? <Message title="Visit on the go" detail="Open the studio on a computer to create and install your exhibition." action={exitWorkspace} label="Back to galleries" /> : <Message title="Opening your studio…" />
  }
  else if (path === '/storage') content = <ArtistStorage exhibitions={mine} onSave={persist} onExit={exitWorkspace} onCreate={createExhibition} canEdit={canCreate}/>
  else if (section === 'studio' && id) {
    const draft = mine.find(item => item.id === id)
    if (!canCreate) content = <Message title="Visit on the go" detail="Open the studio on a computer to create and install your exhibition." action={exitWorkspace} label="Back to galleries" />
    else if (!draft) content = <Message title="Draft unavailable" detail="Sign in to the account that owns this draft." action={exitWorkspace} label="Back to galleries" />
    else content = <Studio key={id} exhibition={draft} onSave={persist} onPublish={onPublish} onExit={exitWorkspace} />
  } else if (section === '' || section === 'explore' || section === 'profile' || section === 'messages') {
    const page: DashboardProps['page'] = section || 'home'
    content = !loaded && !mine.length ? <Message title="Opening ArtSocial…" /> :
      <Dashboard page={page} artistId={owner} profileStats={owner ? { followers, views, rank } : undefined}
        messages={owner && section === 'messages' && <Messages userId={owner} />}
        accountSettings={<>
        {owner && page === 'profile' && <PasswordChange />}
        {workspaceReady && legacy && page === 'profile' && <aside className="app-recovery"><h2>Earlier drafts on this device</h2><p>If you made the drafts saved here before accounts were introduced, you can move them into your private account.</p><button onClick={recover}>Recover my earlier drafts</button></aside>}
        </>}
        onSignIn={() => navigate('/auth')} onSignOut={owner ? leaveAccount : undefined} mine={mine} published={published} profile={profile} canCreate={canCreate}
        onNavigate={page => navigate(page === 'home' ? '/' : '/' + page)}
        onCreate={createExhibition} onStorage={() => navigate('/storage')}
        onEdit={edit} onVisit={visit} onProfileSave={updateProfile} />

  } else content = <Message title="Page unavailable" action={exitWorkspace} label="Back to galleries" />
  return <><Suspense fallback={<Message title="Opening the gallery…" />}>{content}</Suspense>{notice && <div className="app-notice" role="alert">
    <span>{notice}</span><button onClick={() => { setNotice(''); setReload(n => n + 1); retry() }}>Retry</button><button onClick={() => setNotice('')} aria-label="Dismiss">×</button>
  </div>}</>
}
