import { createClient, type User } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import type { Exhibition, Profile } from '../core/types.ts'

type RuntimeConfig = { supabaseUrl?: string; supabasePublishableKey?: string }
const config = (globalThis as { artSocialConfig?: RuntimeConfig }).artSocialConfig
const url = config?.supabaseUrl || import.meta.env?.VITE_SUPABASE_URL
const key = config?.supabasePublishableKey || import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY
const client = url && key ? createClient(url, key) : null
export function socialClient() {
  if (!client) throw new Error('Accounts are unavailable. Please try again later.')
  return client
}
export async function accountHeaders(): Promise<Record<string, string>> {
  const { data, error } = await socialClient().auth.getSession()
  if (error || !data.session) throw new Error('Sign in to continue.')
  return { Authorization: 'Bearer ' + data.session.access_token }
}
export function useAccount() {
  const [account, setAccount] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: !!client })
  useEffect(() => {
    if (!client) return
    // Serialize cookie changes so a slower previous login cannot replace the current media identity.
    let live = true
    let pending = Promise.resolve()
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      pending = pending.then(async () => {
        if (!live) return
        if (session) {
          await fetch('/api/account/media-session', { method: 'POST',
            headers: { Authorization: 'Bearer ' + session.access_token } }).catch(() => {})
        } else {
          await fetch('/api/account/media-session', { method: 'DELETE' }).catch(() => {})
        }
        if (live) setAccount({ user: session?.user ?? null, loading: false })
      })
    })
    return () => { live = false; data.subscription.unsubscribe() }
  }, [])
  return account
}
export async function signOut() {
  const { error } = await socialClient().auth.signOut({ scope: 'local' })
  if (error) throw error
}
export async function getProfile(id: string): Promise<Profile> {
  const { data, error } = await socialClient().from('artist_profiles').select('name,bio,avatar,website,cv,email,socials').eq('id', id).single()
  if (error) throw new Error(error.message)
  return { ...data, avatar: data.avatar ?? undefined, website: data.website ?? undefined,
    cv: data.cv ?? undefined, email: data.email ?? undefined } as Profile
}
export async function saveProfile(id: string, profile: Profile) {
  const { name, bio, avatar, website, cv, email, socials } = profile
  const { error } = await socialClient().from('artist_profiles').update({ name, bio, avatar: avatar || null,
    website: website || null, cv: cv || null, email: email || null, socials: socials || [] }).eq('id', id).select('id').single()
  if (error) throw new Error(error.message)
}
export async function getFollowerCount(id: string) {
  const { count, error } = await socialClient().from('artist_follows').select('follower', { count: 'exact', head: true }).eq('following', id)
  if (error) throw new Error(error.message)
  return count ?? 0
}
export async function readAccountDrafts(userId: string): Promise<Exhibition[]> {
  const drafts: Exhibition[] = []
  for (let start = 0; ; start += 100) {
    const { data, error } = await socialClient().from('artist_drafts').select('document').eq('owner', userId)
      .order('id').range(start, start + 99)
    if (error) throw new Error(error.message)
    drafts.push(...data.map(row => row.document as Exhibition))
    if (data.length < 100) return drafts
  }
}
export async function saveAccountDraft(userId: string, exhibition: Exhibition) {
  const { error } = await socialClient().from('artist_drafts').upsert({ owner: userId, id: exhibition.id,
    document: exhibition, updated_at: exhibition.updatedAt }, { onConflict: 'owner,id' })
  if (error) throw new Error(error.message)
}
export async function optionalAccountHeaders(): Promise<Record<string, string>> {
  const session = (await client?.auth.getSession())?.data.session
  return session ? { Authorization: 'Bearer ' + session.access_token } : {}
}
