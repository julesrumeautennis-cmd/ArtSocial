import type { Exhibition, Profile } from './types'

export const accountPrefix = (owner: string) => 'artsocial.account.' + owner + '.'
const legacyPrefix = 'artsocial.draft.v1.'

function load<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) || 'null') }
  catch { return null }
}
function drafts(prefix: string): Exhibition[] {
  try {
    return Object.keys(localStorage).filter(key => key.startsWith(prefix)).map(key => load<Exhibition>(key))
      .filter((item): item is Exhibition => Boolean(item?.id && Array.isArray(item.artworks) && Array.isArray(item.placements)))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } catch { return [] }
}
export function listMine(owner: string) {
  return drafts(accountPrefix(owner) + 'draft.').map(item => ({ ...item, artistId: owner }))
}
export function saveMine(owner: string, item: Exhibition) {
  localStorage.setItem(accountPrefix(owner) + 'draft.' + item.id, JSON.stringify({ ...item, artistId: owner }))
}
export function hasLegacyDrafts() { return drafts(legacyPrefix).length > 0 }
export function recoverLegacyDrafts(owner: string) {
  for (const item of drafts(legacyPrefix)) {
    const prefix = accountPrefix(owner)
    // A working copy on another device can already use the same exhibition ID.
    // Keep both versions and leave the existing publication rights with the original.
    const existing = load<Exhibition>(prefix + 'draft.' + item.id)
    const recovered = existing && JSON.stringify({ ...existing, artistId: owner }) !== JSON.stringify({ ...item, artistId: owner })
      ? { ...item, id: randomHex(12), status: 'draft' as const, views: 0 }
      : item
    saveMine(owner, recovered)
    for (const part of ['key', 'studio']) {
      const oldKey = 'artsocial.' + part + '.v1.' + item.id
      const value = localStorage.getItem(oldKey)
      if (value && !localStorage.getItem(prefix + part + '.' + item.id)) localStorage.setItem(prefix + part + '.' + item.id, value)
      if (value && recovered.id !== item.id && part === 'studio') localStorage.setItem(prefix + 'studio.' + recovered.id, value)
      localStorage.removeItem(oldKey)
    }
    localStorage.removeItem(legacyPrefix + item.id)
  }
}
export function cachedProfile(owner: string) { return load<Profile>(accountPrefix(owner) + 'profile') }
export function cacheProfile(owner: string, profile: Profile) {
  localStorage.setItem(accountPrefix(owner) + 'profile', JSON.stringify(profile))
}
function randomHex(length: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), byte => byte.toString(16).padStart(2, '0')).join('')
}
export function editKey(owner: string, id: string) {
  const key = accountPrefix(owner) + 'key.' + id
  let secret = localStorage.getItem(key)
  if (!secret) { secret = randomHex(32); localStorage.setItem(key, secret) }
  return secret
}
export function newDraft(owner: string, profile: Profile): Exhibition {
  const id = randomHex(12)
  return { id, artistId: owner, roomVersion: 'dulwich', title: 'Untitled exhibition', artist: profile.name,
    description: '', cover: '', artworks: [], placements: [], status: 'draft', views: 0, updatedAt: new Date().toISOString() }
}
