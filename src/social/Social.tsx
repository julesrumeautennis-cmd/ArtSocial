import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpRight, Mail, Search } from 'lucide-react'
import { socialClient } from './client'
import './social.css'

const failure = (e: unknown) => e instanceof Error ? e.message : 'Please try again.'
type Person = { id: string; name: string; avatar: string | null }
type Conversation = Omit<Person, 'id'> & { peer: string; body: string; sent_at: string }
type Letter = { id: number; sender: string; body: string; sent_at: string }
function Portrait({ person }: { person: Pick<Person, 'name' | 'avatar'> }) {
  return <span className="social-portrait">{person.avatar ? <img src={person.avatar} alt="" /> : person.name.trim().slice(0, 1).toUpperCase()}</span>
}
export function AuthForm({ onDone }: { onDone?: () => void }) {
  const [signup, setSignup] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username')).trim().toLowerCase()
    const password = String(form.get('password'))
    setBusy(true); setMessage('')
    try {
      const db = socialClient()
      if (signup) {
        const { error } = await db.functions.invoke('artsocial-register', { body: { username, password, name: String(form.get('name')).trim() } })
        if (error) {
          const details = await error.context?.json?.().catch(() => null)
          throw new Error(details?.message || 'Could not create your account. Please try again.')
        }
      }
      const { data: alias, error } = await db.rpc('artist_login_alias', { handle: username })
      if (error) throw new Error('Sign-in is temporarily unavailable.')
      if (!alias) throw new Error('Check your username and password.')
      const signin = await db.auth.signInWithPassword({ email: alias, password })
      if (signin.error) throw new Error('Check your username and password.')
      onDone?.()
    } catch (error) { setMessage(failure(error)) }
    finally { setBusy(false) }
  }
  return <section className="social-auth social-panel"><div className="social-auth-heading"><p className="social-kicker">ArtSocial</p>
    <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
    <p>{signup ? 'Choose the name artists will see on your profile.' : 'Sign in to open your studio and messages.'}</p></div>
    <form onSubmit={submit}>
      {signup && <label>Artist name<input name="name" required maxLength={140} autoComplete="name" /></label>}
      <label>Username<input name="username" required pattern="[a-zA-Z][a-zA-Z0-9_]{2,29}" maxLength={30} autoComplete="username"
        autoCapitalize="none" spellCheck={false} title="3–30 letters, digits or underscores, starting with a letter." /></label>
      {signup && <small>Use 3–30 letters, digits or underscores, starting with a letter.</small>}
      <label>Password<input name="password" type="password" required minLength={signup ? 10 : 1} maxLength={128}
        autoComplete={signup ? 'new-password' : 'current-password'} /></label>
      {signup && <small>Use at least 10 characters. Keep your username and password in a safe place.</small>}
      {message && <p role="alert">{message}</p>}
      <button className="social-primary" disabled={busy}>{signup ? 'Create account' : 'Sign in'} <ArrowUpRight size={16}/></button>
    </form><button className="social-text" disabled={busy} onClick={() => { setSignup(!signup); setMessage('') }}>{signup ? 'Back to sign in' : 'Create account'}</button>
  </section>
}
export function PasswordChange() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function change(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setBusy(true); setMessage('')
    try {
      const { error } = await socialClient().auth.updateUser({ password: String(new FormData(form).get('password')) })
      if (error) throw error
      form.reset(); setMessage('Password updated.')
    } catch (e) { setMessage(failure(e)) } finally { setBusy(false) }
  }
  return <details className="social-password"><summary>Change password</summary><form onSubmit={change}>
    <label>New password<input name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
    <button disabled={busy}>Save password</button>{message && <span role="status">{message}</span>}</form></details>
}
export function People({ userId, onMessage }: { userId: string; onMessage: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [people, setPeople] = useState<Person[]>([])
  const [following, setFollowing] = useState(new Set<string>())
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    setLoading(true)
    const timer = window.setTimeout(async () => {
      try {
        const db = socialClient()
        const fragment = query.trim().replace(/[\\%_]/g, '\\$&')
        const { data, error } = await db.from('artist_profiles').select('id,name,avatar').neq('id', userId).ilike('name', '%' + fragment + '%')
          .order('name').order('id').limit(30)
        if (error) throw new Error(error.message)
        const ids = data.map(row => row.id as string)
        const links = ids.length ? await db.from('artist_follows').select('following').eq('follower', userId).in('following', ids) : { data: [], error: null }
        if (links.error) throw new Error(links.error.message)
        if (active) { setPeople(data as Person[]); setFollowing(new Set(links.data.map(row => row.following))); setMessage('') }
      } catch (e) { if (active) setMessage(failure(e)) }
      finally { if (active) setLoading(false) }
    }, query ? 180 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [query, userId])
  async function toggle(id: string) {
    if (busy) return
    setBusy(id); setMessage('')
    try {
      const db = socialClient()
      const previously = following.has(id)
      const { error } = previously
        ? await db.from('artist_follows').delete().eq('follower', userId).eq('following', id)
        : await db.from('artist_follows').insert({ follower: userId, following: id })
      if (error && error.code !== '23505') throw new Error(error.message)
      setFollowing(prev => { const next = new Set(prev); if (previously) next.delete(id); else next.add(id); return next })
    } catch (e) { setMessage(failure(e)) } finally { setBusy('') }
  }
  return <section className="social-people"><label className="social-search"><Search size={17} /><input aria-label="Find artists" type="search"
    placeholder="Find artists by name" value={query} onChange={e => setQuery(e.target.value)} /></label>
    {message && <p role="alert">{message}</p>}{loading ? <p role="status">Finding artists…</p> : !people.length && <p>No artists found.</p>}
    {!loading && people.map(person => <div className="social-person" key={person.id}><Portrait person={person} /><strong>{person.name}</strong>
      <button type="button" disabled={!!busy} aria-pressed={following.has(person.id)} onClick={() => void toggle(person.id)}>{following.has(person.id) ? 'Following' : 'Follow'}</button>
      <button type="button" aria-label={'Message ' + person.name} onClick={() => onMessage(person.id)}><Mail size={16}/></button>
    </div>)}</section>
}
export function Messages({ userId, recipientId }: { userId: string; recipientId?: string }) {
  const [peer, setPeer] = useState(recipientId || '')
  const [directory, setDirectory] = useState(false)
  const [inbox, setInbox] = useState<Conversation[]>([])
  const [person, setPerson] = useState<Person | null>(null)
  const [letters, setLetters] = useState<Letter[]>([])
  const [body, setBody] = useState('')
  const [limit, setLimit] = useState(40)
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)
  useEffect(() => { setPeer(recipientId || '') }, [recipientId, userId])
  useEffect(() => { setLetters([]); setPerson(null); setBody(''); setLimit(40); setLoaded(false); setError('') }, [peer, userId])
  useEffect(() => {
    let live = true
    let timer = 0
    async function load() {
      try {
        const db = socialClient()
        if (peer) {
          if (!/^[a-f0-9-]{36}$/i.test(peer)) throw new Error('Artist unavailable.')
          const [who, thread] = await Promise.all([
            db.from('artist_profiles').select('id,name,avatar').eq('id', peer).single(),
            db.from('artist_messages').select('id,sender,body,sent_at').or('and(sender.eq.' + userId + ',recipient.eq.' + peer +
              '),and(sender.eq.' + peer + ',recipient.eq.' + userId + ')').order('id', { ascending: false }).limit(limit + 1),
          ])
          if (who.error || thread.error) throw new Error(who.error?.message || thread.error?.message)
          if (live) { setPerson(who.data as Person); setMore(thread.data.length > limit); setLetters(thread.data.slice(0, limit).reverse() as Letter[]) }
        } else {
          const { data, error } = await db.rpc('artist_inbox')
          if (error) throw new Error(error.message)
          if (live) setInbox(data as Conversation[])
        }
        if (live) setError('')
      } catch (e) { if (live) setError(failure(e)) }
      finally { if (live) { setLoaded(true); timer = window.setTimeout(load, 5000) } }
    }
    void load()
    return () => { live = false; clearTimeout(timer) }
  }, [peer, userId, version, limit])
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!body.trim() || !peer || busy) return
    setBusy(true); setError('')
    try {
      const { error } = await socialClient().from('artist_messages').insert({ sender: userId, recipient: peer, body: body.trim() })
      if (error) throw new Error(error.message)
      setBody(''); setVersion(n => n + 1)
    } catch (e) { setError(failure(e)) } finally { setBusy(false) }
  }
  return <section className="social-messages social-panel">
    <div className="social-heading">{(peer || directory) && <button type="button" aria-label="Back to inbox" onClick={() => { setPeer(''); setDirectory(false) }}><ArrowLeft size={16}/></button>}
      <h2>{peer ? person?.name || 'Conversation' : directory ? 'Find artists' : 'Messages'}</h2>
      {!peer && !directory && <button className="social-primary" onClick={() => setDirectory(true)}>New message</button>}
    </div>{error && <p role="alert">{error}</p>}
    {peer ? <>{more && <button onClick={() => setLimit(n => n + 40)}>Earlier messages</button>}
      <div className="social-thread">{letters.map(letter => <div key={letter.id} className={letter.sender === userId ? 'outgoing' : ''}>
        <p>{letter.body}</p><time dateTime={letter.sent_at}>{new Date(letter.sent_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time>
      </div>)}{loaded && person && !letters.length && <p>Start a conversation with {person.name}.</p>}</div>
      {person && <form onSubmit={send} className="social-compose"><label>Message<textarea rows={3} maxLength={4000} value={body} onChange={e => setBody(e.target.value)} required /></label>
        <button className="social-primary" disabled={busy || !body.trim()}>Send message</button></form>}</>
    : directory ? <People userId={userId} onMessage={id => { setPeer(id); setDirectory(false) }} />
    : <>{!loaded && <p role="status">Opening your inbox…</p>}{loaded && !inbox.length && !error && <p>Your conversations will appear here.</p>}
      {inbox.map(item => <button className="social-preview" key={item.peer} onClick={() => setPeer(item.peer)}>
        <Portrait person={item}/><span><strong>{item.name}</strong><span>{item.body}</span></span><ArrowUpRight size={16}/></button>)}</>}
  </section>
}
