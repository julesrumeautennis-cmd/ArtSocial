import { accountHeaders, optionalAccountHeaders } from '../social/client.ts'
import type { Exhibition } from './types'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try { response = await fetch(path, options) }
  catch { throw new Error('Could not reach the gallery. Check the connection and try again.') }
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'The gallery could not finish this request.')
  return payload as T
}
export async function uploadAsset(file: File, publicAvatar = false, sessionHeaders = accountHeaders): Promise<string> {
  if (file.size > 32 * 1024 * 1024) throw new Error('Choose a file smaller than 32 MB.')
  const access = { ...(await sessionHeaders()), ...(publicAvatar ? { 'X-ArtSocial-Avatar': 'public' } : {}) }
  const headers = { ...access, 'Content-Type': 'application/octet-stream' }
  if (file.size > 4_000_000) {
    const upload = await request<{ direct: true } | { uploadUrl: string; id: string }>('/api/media/uploads', {
      method: 'POST', headers: { ...access, 'Content-Type': 'application/json' }, body: JSON.stringify({ size: file.size }),
    })
    if ('uploadUrl' in upload) {
      const response = await fetch(upload.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': 'application/octet-stream' } })
      if (!response.ok) throw new Error('The upload did not finish. Choose the file again.')
      const result = await request<{ url: string }>('/api/media/uploads/' + upload.id, { method: 'POST', headers: access })
      return result.url
    }
  }
  const { url } = await request<{url: string}>('/api/media', { method: 'POST', body: file, headers })
  return url
}
export function getPublished() { return request<Exhibition[]>('/api/exhibitions') }
export function getExhibition(id: string) { return request<Exhibition>('/api/exhibitions/' + encodeURIComponent(id)) }
export async function publishExhibition(item: Exhibition, secret: string) {
  const installed = new Set(item.placements.map(p => p.artworkId))
  const artworks = item.artworks.filter(a => installed.has(a.id)).map(({ notes: _notes, ...work }) => work)
  return request<Exhibition>('/api/exhibitions/' + encodeURIComponent(item.id), { method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(await accountHeaders()), 'X-ArtSocial-Editing-Key': secret }, body: JSON.stringify({ ...item, artworks }) })
}
export async function registerVisit(id: string) {
  return request<{views: number}>('/api/exhibitions/' + encodeURIComponent(id) + '/visits', { method: 'POST', headers: await optionalAccountHeaders() })
}
