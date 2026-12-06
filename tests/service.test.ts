import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import { startServer } from '../server/index.ts'
import { catalogue } from '../src/core/catalogue.ts'
import { extension } from '../server/media.ts'

test('publishing persists, separates withheld work and grants editing to the originating browser', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'artsocial-test-'))
  let server = startServer(0, dir, '127.0.0.1')
  await once(server, 'listening')
  let root = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  const request = (path: string, options?: RequestInit) => fetch(root + path, options)
  const close = async () => { const closed = once(server, 'close'); server.close(); await closed }
  try {
    const bytes = await readFile('public/demo/16568.webp')
    const media = await request('/api/media', { method: 'POST', body: bytes })
    assert.equal(media.status, 201)
    const { url } = await media.json()
    assert.match(url, /^\/media\/[a-f0-9]{64}\.webp$/)
    const original = await request(url)
    assert.equal(original.headers.get('content-type'), 'image/webp')
    assert.deepEqual(Buffer.from(await original.arrayBuffer()), bytes)
    const [first, second] = catalogue[0].artworks
    const show = { ...catalogue[0], id: 'student-show', title: 'First hanging', cover: '',
      artworks: [{ ...first, image: url, imageAspect: 4 / 3, notes: 'Private working note' }, second], placements: [catalogue[0].placements[0]] }
    const put = (item: unknown = show, owner = 'a'.repeat(64)) => request('/api/exhibitions/student-show', {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + owner }, body: JSON.stringify(item) })
    assert.equal((await put()).status, 201)
    const view = await (await request('/api/exhibitions/student-show')).json()
    assert.equal(view.artworks.length, 1)
    assert.equal(view.roomVersion, 'light-hall')
    assert.equal(view.artworks[0].notes, undefined)
    assert.equal(view.artworks[0].imageAspect, 4 / 3)
    assert.equal(view.cover, url)
    assert.equal(view.owner, undefined)
    assert.equal((await put(show, 'b'.repeat(64))).status, 403)
    assert.equal((await put({ ...show, placements: [{ ...show.placements[0], x: -100 }] })).status, 422)
    assert.equal((await put({ ...show, artworks: [{ ...show.artworks[0], imageAspect: 0 }] })).status, 422)
    const olderHang = { ...show, artworks: [first], placements: [{ ...show.placements[0], surface: 'west' as const, x: 425 }] }
    assert.equal((await put(olderHang)).status, 422)
    assert.equal((await put({ ...olderHang, roomVersion: 'dulwich' })).status, 422)
    assert.equal((await put({ ...show, roomVersion: 'salon' })).status, 200)
    assert.equal((await put({ ...show, roomVersion: 'unknown' })).status, 422)
    assert.equal((await put({ ...olderHang, roomVersion: undefined })).status, 200)
    const enter = await request('/api/exhibitions/student-show/visits', { method: 'POST' })
    const cookie = enter.headers.get('set-cookie')!.split(';')[0]
    assert.equal((await enter.json()).views, 1)
    const again = await request('/api/exhibitions/student-show/visits', { method: 'POST', headers: { Cookie: cookie } })
    assert.equal((await again.json()).views, 1)
    assert.equal((await put({ ...show, title: 'Second hanging' })).status, 200)
    await close()
    server = startServer(0, dir, '127.0.0.1'); await once(server, 'listening')
    root = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
    const index = await (await request('/api/exhibitions')).json()
    assert.equal(index[0].title, 'Second hanging')
    assert.equal(index[0].views, 1)
    assert.equal((await request(url)).status, 200)
    assert.equal((await request('/api/exhibitions/unknown')).status, 404)
    assert.equal((await request('/api/media', { method: 'POST', body: 'not an artwork' })).status, 415)
  } finally { await close(); await rm(dir, { recursive: true, force: true }) }
})
test('GLB validation accepts portable meshes and reports missing embedded resources', () => {
  function model(doc: object) {
    const content = Buffer.from(JSON.stringify(doc))
    const bytes = Buffer.alloc(20 + content.length)
    bytes.write('glTF'); bytes.writeUInt32LE(2,4); bytes.writeUInt32LE(bytes.length,8)
    bytes.writeUInt32LE(content.length,12); bytes.write('JSON',16); content.copy(bytes,20)
    return bytes
  }
  const base = { asset: { version: '2.0' }, meshes: [{}] }
  assert.equal(extension(model(base)), '.glb')
  assert.throws(() => extension(model({ ...base, buffers: [{ uri: 'missing.bin' }] })), /embedded/)
})
