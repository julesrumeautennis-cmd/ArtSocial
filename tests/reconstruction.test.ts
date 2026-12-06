import assert from 'node:assert/strict'
import test from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { reconstructionService } from '../server/reconstruction.ts'

test('detailed reconstruction resumes a single provider task and preserves the returned embedded GLB', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE media(path TEXT PRIMARY KEY, bytes BLOB NOT NULL)')
  const photo = '/media/' + 'f'.repeat(64) + '.png'
  db.prepare('INSERT INTO media VALUES(?,?)').run(photo, Buffer.from([1, 2, 3]))
  const doc = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, meshes: [{ primitives: [] }] }))
  const glb = Buffer.alloc(20 + doc.length)
  glb.write('glTF'); glb.writeUInt32LE(2,4); glb.writeUInt32LE(glb.length,8); glb.writeUInt32LE(doc.length,12); glb.write('JSON',16); doc.copy(glb,20)
  let submissions = 0
  const result = '/media/' + 'a'.repeat(64) + '.glb'
  const send: typeof fetch = async (url, init) => {
    if (init?.method === 'POST') {
      submissions++
      const options = JSON.parse(String(init.body))
      assert.equal(options.image_urls[0], 'data:image/png;base64,AQID')
      assert.equal(options.enable_pbr, true)
      assert.equal(options.geometry_resolution, '4k')
      return Response.json({ id: 'fixture-task' })
    }
    if (String(url).endsWith('/tasks/fixture-task')) return Response.json({ status: 'SUCCEEDED', output: { model_urls: { glb: 'https://assets.meshy.ai/fixture.glb' } } })
    assert.equal(String(url), 'https://assets.meshy.ai/fixture.glb')
    assert.equal(init?.headers, undefined)
    return new Response(glb)
  }
  try {
    const service = reconstructionService(db, bytes => { assert.deepEqual(bytes, glb); return result }, send)
    const [one, two] = await Promise.all([service.create([photo]), service.create([photo])])
    assert.equal(one.id, two.id)
    assert.equal((await service.status(one.id)).model, result)
    assert.equal((await service.create([photo])).state, 'ready')
    assert.equal(submissions, 1)
  } finally { db.close() }
})
test('an interrupted provider submission is not charged again on retry', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE media(path TEXT PRIMARY KEY, bytes BLOB NOT NULL)')
  const photo = '/media/' + 'c'.repeat(64) + '.jpg'
  db.prepare('INSERT INTO media VALUES(?,?)').run(photo, Buffer.from([1]))
  let calls = 0
  try {
    const service = reconstructionService(db, () => '', async () => { calls++; throw new Error('Network unavailable') })
    assert.equal((await service.create([photo])).state, 'unconfirmed')
    assert.equal((await service.create([photo])).state, 'unconfirmed')
    assert.equal(calls, 1)
  } finally { db.close() }
})
