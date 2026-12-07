import { useCallback, useEffect, useRef, useState } from 'react'
import { getFollowerCount, getProfile, readAccountDrafts, saveAccountDraft, saveProfile } from '../social/client'
import { accountPrefix, cacheProfile, cachedProfile, listMine, saveMine } from './library'
import type { Exhibition, Profile } from './types'

const blankProfile: Profile = { name: 'Your studio', bio: '' }

export function useWorkspace(owner: string | undefined, report: (message: string) => void) {
  const [mine, setMine] = useState<Exhibition[]>(() => owner ? listMine(owner) : [])
  const [profile, setProfile] = useState(() => (owner && cachedProfile(owner)) || blankProfile)
  const [followers, setFollowers] = useState(0)
  const [loaded, setLoaded] = useState(!owner)
  const [refresh, setRefresh] = useState(0)
  const profileVersion = useRef(0)
  const current = useRef(mine)
  const remote = useRef(new Map<string, string>())
  const inFlight = useRef(new Map<string, Promise<void>>())
  const mounted = useRef(true)

  const update = useCallback((item: Exhibition) => {
    const items = [item, ...current.current.filter(other => other.id !== item.id)].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))
    current.current = items
    setMine(items)
  }, [])
  const persist = useCallback((item: Exhibition) => {
    if (!owner) throw new Error('Sign in to save your work.')
    const previous = current.current.find(other => other.id === item.id)
    const lastTime = Date.parse(previous?.updatedAt ?? '') || 0
    const saved = { ...item, artistId: owner, updatedAt: new Date(Math.max(Date.now(), lastTime + 1)).toISOString() }
    try { saveMine(owner, saved) } catch { report('This browser could not cache the draft. Keep the studio open until it syncs.') }
    update(saved)
  }, [owner, update, report])
  const retry = useCallback(() => setRefresh(n => n + 1), [])

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => {
    if (!owner) return
    let active = true
    const version = profileVersion.current
    const profileRequest = getProfile(owner).then(value => {
      if (active && version === profileVersion.current) {
        setProfile(value)
        try { cacheProfile(owner, value) } catch { /* Remote profile remains available. */ }
      }
    }).catch(() => { if (active) report('Your profile could not be loaded. Retry to reconnect.') })
    getFollowerCount(owner).then(count => { if (active) setFollowers(count) })
      .catch(() => { if (active) report('Your follower count could not be loaded. Retry to reconnect.') })
    const draftRequest = readAccountDrafts(owner).then(items => {
      if (!active) return
      const local = new Map(current.current.map(item => [item.id, item]))
      for (const item of items) {
        remote.current.set(item.id, item.updatedAt)
        if ((local.get(item.id)?.updatedAt || '') >= item.updatedAt) continue
        const saved = { ...item, artistId: owner }
        local.set(item.id, saved)
        try { saveMine(owner, saved) } catch { /* The remote copy is durable. */ }
      }
      current.current = [...local.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      setMine(current.current)
    }).catch(() => { if (active) report('Your private drafts could not sync. Retry when connected.') })
    void Promise.all([profileRequest, draftRequest]).then(() => { if (active) setLoaded(true) })
    const sync = (event: StorageEvent) => {
      if (!event.key?.startsWith(accountPrefix(owner) + 'draft.') || !event.newValue) return
      const item = listMine(owner).find(item => accountPrefix(owner) + 'draft.' + item.id === event.key)
      if (item && item.updatedAt > (current.current.find(other => other.id === item.id)?.updatedAt ?? '')) update(item)
    }
    window.addEventListener('storage', sync)
    window.addEventListener('online', retry)
    return () => { active = false; window.removeEventListener('storage', sync); window.removeEventListener('online', retry) }
  }, [owner, report, refresh, retry, update])

  const flush = useCallback(async () => {
    if (!owner) return
    const uploads = current.current.map(initial => {
      const pending = inFlight.current.get(initial.id)
      if (pending) return pending
      if (initial.updatedAt <= (remote.current.get(initial.id) || '')) return
      const upload = (async () => {
        let item: Exhibition | undefined = initial
        while (mounted.current && item && item.updatedAt > (remote.current.get(item.id) || '')) {
          await saveAccountDraft(owner, item)
          remote.current.set(item.id, item.updatedAt)
          item = current.current.find(other => other.id === initial.id)
        }
      })().finally(() => inFlight.current.delete(initial.id))
      inFlight.current.set(initial.id, upload)
      return upload
    })
    await Promise.all(uploads)
  }, [owner])

  useEffect(() => {
    if (!owner || !loaded) return
    const timer = window.setTimeout(() => {
      void flush().catch(() => { if (mounted.current) report('Your draft could not sync to your account. Retry when connected.') })
    }, 400)
    return () => clearTimeout(timer)
  }, [owner, loaded, mine, refresh, report, flush])

  const updateProfile = async (next: Profile) => {
    if (!owner) throw new Error('Sign in to edit your profile.')
    profileVersion.current++
    await saveProfile(owner, next)
    if (!mounted.current) return
    setProfile(next)
    try { cacheProfile(owner, next) } catch { /* The remote copy is durable. */ }
  }
  return { mine, profile, followers, loaded, persist, updateProfile, retry, flush }
}
