import assert from 'node:assert/strict'
import { test } from 'node:test'
import gallery from '../api/gallery.ts'
import { uploadAsset } from '../src/core/api.ts'

test('hosted routes serve health and reject invalid requests before accessing storage', async () => {
  const root = 'https://gallery.example'
  const call = (path: string, options?: RequestInit) => gallery.fetch(new Request(root + path, options))
  assert.deepEqual(await (await call('/api/gallery?route=api/health')).json(), { status: 'ok' })
  assert.deepEqual(await (await call('/api/sculpture/capabilities')).json(), { enabled: false })
  assert.equal((await call('/api/sculpture/jobs', { method: 'POST' })).status, 403)
  assert.equal((await call('/api/media', { method: 'POST', headers: { Origin: 'https://other.example' } })).status, 403)
  assert.equal((await call('/api/media', { method: 'POST', body: 'unsupported' })).status, 401)
  assert.equal((await call('/api/media/uploads', { method: 'POST', body: '{"size":33554433}' })).status, 401)
  assert.equal((await call('/api/exhibitions/example', { method: 'PUT', body: '{}' })).status, 401)
  assert.equal((await call('/api/gallery?route=media/production/media-index.json')).status, 404)
})

test('large uploads keep original bytes on local hosts and use the negotiated URL on Vercel', async t => {
  const image = new File([new Uint8Array(4_100_000)], 'study.webp', { type: 'image/webp' })
  const calls: string[] = []
  let local = false
  t.mock.method(globalThis, 'fetch', async (path: string, options: RequestInit) => {
    calls.push(path)
    if (path === '/api/media/uploads') {
      assert.deepEqual(JSON.parse(options.body as string), { size: image.size })
      return Response.json(local ? { direct: true } : { uploadUrl: 'https://upload.example/one', id: 'one' })
    }
    if (path === 'https://upload.example/one' || path === '/api/media') {
      const headers = new Headers(options.headers)
      assert.equal(headers.get('Authorization'), local ? 'Bearer account-session' : null)
      assert.equal(options.body, image)
      assert.equal(options.method, local ? 'POST' : 'PUT')
    }
    return Response.json({ url: '/media/original.webp' })
  })
  assert.equal(await uploadAsset(image, false, async () => ({ Authorization: 'Bearer account-session' })), '/media/original.webp')
  assert.deepEqual(calls, ['/api/media/uploads', 'https://upload.example/one', '/api/media/uploads/one'])
  calls.length = 0
  local = true
  assert.equal(await uploadAsset(image, false, async () => ({ Authorization: 'Bearer account-session' })), '/media/original.webp')
  assert.deepEqual(calls, ['/api/media/uploads', '/api/media'])
})
