import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { provisionTestAccount, testAccountConfig } from './accounts.ts'

test('Supabase provisions a username and limits messages, follows and drafts to the authenticated participants', async () => {
  const { url, publicKey } = testAccountConfig()
  const [alice, bob, cara] = await Promise.all([provisionTestAccount('Alice'), provisionTestAccount('Bob'), provisionTestAccount('Cara')])
  const api = (accessToken?: string) => createClient(url, publicKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: accessToken ? { Authorization: 'Bearer ' + accessToken } : {} },
  })
  const direct = await api().auth.signUp({ email: crypto.randomUUID() + '@artists.artsocial.invalid', password: crypto.randomUUID() })
  assert.ok(direct.error, 'A direct Auth signup must never create an ArtSocial member')
  assert.equal(direct.data.user, null)
  const a = api(alice.accessToken), b = api(bob.accessToken), c = api(cara.accessToken), guest = api()
  // The local GoTrue Admin API sets app_metadata as part of account creation.
  const lookup = await guest.rpc('artist_login_alias', { handle: alice.username })
  assert.ok((await guest.rpc('reserve_artist_registration', { handle: 'direct' })).error)
  assert.ok((await a.rpc('reserve_artist_registration', { handle: 'direct' })).error)
  assert.ifError(lookup.error)
  assert.match(lookup.data, /^[a-f0-9-]{36}@artists\.artsocial\.invalid$/)
  assert.equal((await a.from('artist_profiles').select('name').eq('id', alice.id).single()).data?.name, 'Alice')
  assert.ifError((await a.from('artist_messages').insert({ sender: alice.id, recipient: bob.id, body: 'An opening' })).error)
  assert.ok((await c.from('artist_messages').insert({ sender: alice.id, recipient: bob.id, body: 'Wrong sender' })).error)
  assert.equal((await b.rpc('artist_inbox')).data[0].peer, alice.id)
  assert.deepEqual((await c.from('artist_messages').select('*')).data, [])
  assert.ok((await guest.from('artist_messages').select('*')).error)
  assert.ifError((await b.from('artist_follows').insert({ follower: bob.id, following: alice.id })).error)
  assert.ok((await c.from('artist_follows').insert({ follower: bob.id, following: cara.id })).error)
  assert.deepEqual((await c.from('artist_follows').delete().eq('follower', bob.id).select()).data, [])
  const draft = { owner: alice.id, id: 'my-show', updated_at: new Date().toISOString(), document: { id: 'my-show', title: 'Private' } }
  assert.ifError((await a.from('artist_drafts').upsert(draft)).error)
  assert.ifError((await a.from('artist_drafts').upsert({ ...draft, updated_at: '2001-01-01', document: { id: 'my-show', title: 'Stale' } })).error)
  assert.equal((await a.from('artist_drafts').select('document').eq('id', 'my-show').single()).data?.document.title, 'Private')
  assert.deepEqual((await b.from('artist_drafts').select('*')).data, [])
  assert.ok((await b.from('artist_drafts').upsert(draft)).error)
  assert.ok((await guest.rpc('allow_artist_registration', { network_hash: 'a'.repeat(64) })).error)
})
