import type { Exhibition, Profile } from './types'
const prefix = 'artsocial.draft.v1.'
const profileKey = 'artsocial.profile.v1'
const defaultProfile: Profile = { name: 'Your studio', bio: '' }

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback }
  catch { return fallback }
}
export function listMine(): Exhibition[] {
  try {
    const saved = Object.keys(localStorage).filter(key => key.startsWith(prefix)).map(key => load<Exhibition | null>(key, null))
    return saved.filter((item): item is Exhibition => Boolean(item?.id && Array.isArray(item.artworks) && Array.isArray(item.placements)))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  } catch { return [] }
}
export function saveMine(item: Exhibition) {
  localStorage.setItem(prefix + item.id, JSON.stringify(item))
}
export function getProfile() { return load<Profile>(profileKey, defaultProfile) }
export function saveProfile(profile: Profile) { localStorage.setItem(profileKey, JSON.stringify(profile)) }
function randomHex(length: number) {
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), byte => byte.toString(16).padStart(2, '0')).join('')
}
export function editKey(id: string) {
  const key = 'artsocial.key.v1.' + id
  let secret = localStorage.getItem(key)
  if (!secret) { secret = randomHex(32); localStorage.setItem(key, secret) }
  return secret
}
export function newDraft(profile: Profile): Exhibition {
  const id = randomHex(12)
  return { id, roomVersion: 'dulwich', title: 'Untitled exhibition', artist: profile.name === defaultProfile.name ? '' : profile.name,
    description: '', cover: '', artworks: [], placements: [], status: 'draft', views: 0, updatedAt: new Date().toISOString() }
}
