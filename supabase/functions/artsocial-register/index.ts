import { createClient } from 'npm:@supabase/supabase-js@2.120.0'

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' }
const reply = (status: number, message: string) => Response.json({ message }, { status, headers })

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers })
  if (request.method !== 'POST') return reply(405, 'Use the registration form.')
  const publishable = Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'))
  const apiKey = request.headers.get('apikey')
  if (!apiKey || !(publishable.includes(apiKey) || apiKey === Deno.env.get('SUPABASE_ANON_KEY'))) {
    return reply(401, 'Open registration from ArtSocial.')
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'Choose a username and password.')
  const reader = request.body?.getReader()
  if (!reader) return reply(400, 'Choose a username and password.')
  const chunks: Uint8Array[] = []
  let length = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.length
    if (length > 4096) { await reader.cancel(); return reply(413, 'Registration details are too long.') }
    chunks.push(value)
  }
  let details
  try { details = JSON.parse(await new Blob(chunks as BlobPart[]).text()) } catch { return reply(400, 'Choose a username and password.') }
  const username = typeof details?.username === 'string' ? details.username.trim().toLowerCase() : ''
  const name = typeof details?.name === 'string' ? details.name.trim() : ''
  const password = details?.password
  if (!/^[a-z][a-z0-9_]{2,29}$/.test(username) || !name || name.length > 140 ||
    typeof password !== 'string' || password.length < 10 || password.length > 128) return reply(422, 'Check your username, artist name and password.')
  const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
  const secret = keys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!secret) return reply(503, 'Registration is temporarily unavailable.')
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, secret, { auth: { autoRefreshToken: false, persistSession: false } })
  const network = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unavailable'
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret + ':' + network))
  const network_hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  const throttle = await admin.rpc('allow_artist_registration', { network_hash })
  if (throttle.error) return reply(503, 'Registration is temporarily unavailable.')
  if (!throttle.data) return reply(429, 'Too many registrations. Please try again later.')
  const reservation = await admin.rpc('reserve_artist_registration', { handle: username })
  if (reservation.error) return reply(503, 'Registration is temporarily unavailable.')
  if (!reservation.data) return reply(409, 'That username is unavailable.')
  const { error } = await admin.auth.admin.createUser({ email: reservation.data, password,
    email_confirm: true, user_metadata: { name }, app_metadata: { artsocial_handle: username } })
  if (error?.code === 'email_exists' || error?.status === 422) return reply(409, 'That username is unavailable.')
  if (error) return reply(503, 'Registration is temporarily unavailable.')
  return reply(201, 'Account created.')
})
