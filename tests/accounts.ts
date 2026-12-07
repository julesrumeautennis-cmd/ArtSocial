import { execFileSync } from 'node:child_process'
import { parseEnv } from 'node:util'
import { randomUUID } from 'node:crypto'

export function testAccountConfig() {
  let url = process.env.ARTSOCIAL_TEST_SUPABASE_URL
  let publicKey = process.env.ARTSOCIAL_TEST_SUPABASE_PUBLISHABLE_KEY
  let secretKey = process.env.ARTSOCIAL_TEST_SUPABASE_SECRET_KEY
  if (!url) {
    let env
    try {
      env = parseEnv(execFileSync('supabase', ['status', '-o', 'env'], { encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }))
    } catch { throw new Error('Start the local Supabase stack for the ArtSocial account tests. See README.md.') }
    url = env.API_URL
    publicKey = env.ANON_KEY || env.PUBLISHABLE_KEY
    secretKey = env.SERVICE_ROLE_KEY || env.SECRET_KEY
  }
  if (!url || !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname) || !publicKey || !secretKey)
    throw new Error('Account tests require a loopback Supabase instance and its public and administrative test keys.')
  return { url, publicKey, secretKey }
}

export async function provisionTestAccount(name = 'Test artist') {
  const { url, secretKey, publicKey } = testAccountConfig()
  const username = 'artist' + randomUUID().replaceAll('-', '').slice(0, 16)
  const password = randomUUID() + 'a1!'
  const reserve = await fetch(url + '/rest/v1/rpc/reserve_artist_registration', { method: 'POST', headers: {
    apikey: secretKey, Authorization: 'Bearer ' + secretKey, 'Content-Type': 'application/json',
  }, body: JSON.stringify({ handle: username }) })
  if (!reserve.ok) throw new Error('Could not reserve the test username (' + reserve.status + ').')
  const email = await reserve.json()
  const response = await fetch(url + '/auth/v1/admin/users', { method: 'POST', headers: {
    apikey: secretKey, Authorization: 'Bearer ' + secretKey, 'Content-Type': 'application/json',
  }, body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { name }, app_metadata: { artsocial_handle: username } }) })
  if (!response.ok) throw new Error('Could not create an isolated test account (' + response.status + ').')
  const { id } = await response.json()
  const login = await fetch(url + '/auth/v1/token?grant_type=password', { method: 'POST',
    headers: { apikey: publicKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })
  if (!login.ok) throw new Error('Could not sign in the test account (' + login.status + ').')
  return { id: id as string, username, password, accessToken: (await login.json()).access_token as string }
}
