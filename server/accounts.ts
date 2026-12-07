import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import type { Exhibition } from '../src/core/types.ts'
import { RequestError } from './contract.ts'

export async function accountId(authorization?: string | null) {
  const token = /^Bearer ([^\s]+)$/i.exec(authorization || '')?.[1]
  if (!token) throw new RequestError(401, 'Sign in to continue.')
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw new RequestError(503, 'Accounts are temporarily unavailable.')
  const auth = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } })
  const { data, error } = await auth.auth.getUser(token)
  if (error && (error.status ?? 500) >= 500) throw new RequestError(503, 'Accounts are temporarily unavailable.')
  if (!data.user || data.user.is_anonymous) throw new RequestError(401, 'Sign in to continue.')
  return data.user.id
}
export function mayEdit(previous: string | null, owner: string, legacy?: string | null) {
  if (previous === owner) return true
  if (!previous || !/^[a-f0-9]{64}$/.test(previous) || !legacy || !/^[a-f0-9]{64}$/.test(legacy)) return false
  return timingSafeEqual(Buffer.from(previous, 'hex'), createHash('sha256').update(legacy).digest())
}
export function ownedMediaPath(owner: string, bytes: Buffer, extension: string) {
  return '/media/' + createHash('sha256').update(owner).update('\0').update(bytes).digest('hex') + extension
}
export function publicAssets(item: Exhibition) {
  return new Set([item.artistProfile?.avatar, ...item.artworks.flatMap(a => [a.image, ...(a.views || []), a.model])].filter((uri): uri is string => !!uri && uri.startsWith('/media/')))
}
export function mediaCookie(authorization: string | null, secure: boolean) {
  const token = authorization?.slice(7) || ''
  return 'artsocial_media=' + token + '; Path=/media/; HttpOnly; SameSite=Strict; Max-Age=' + (token ? 3600 : 0) + (secure ? '; Secure' : '')
}
export function mediaAuthorization(cookie?: string | null) {
  const token = /(?:^|;\s*)artsocial_media=([^;\s]+)/.exec(cookie || '')?.[1]
  return token ? 'Bearer ' + token : undefined
}

// A signed pseudonym survives later network changes. Requests discarding their
// cookie from the same network receive the same pseudonym for the UTC day.
export function guestVisitor(signingKey: string, cookie: string | null | undefined, network: string) {
  const sign = (value: string) => createHmac('sha256', signingKey).update(value).digest('hex')
  const incoming = /(?:^|;\s*)artsocial_visitor=([a-f0-9]{64})\.([a-f0-9]{64})(?:;|$)/.exec(cookie || '')
  if (incoming && timingSafeEqual(Buffer.from(incoming[2], 'hex'), Buffer.from(sign('cookie:' + incoming[1]), 'hex'))) {
    return { id: incoming[1], cookie: null }
  }
  const id = sign('network:' + new Date().toISOString().slice(0, 10) + ':' + network)
  return { id, cookie: 'artsocial_visitor=' + id + '.' + sign('cookie:' + id) + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000' }
}
