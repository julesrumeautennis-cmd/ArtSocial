import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type { IncomingMessage } from 'node:http'
import { extname } from 'node:path'
import { RequestError, mediaPath } from './contract.ts'
import { extension, mime } from './media.ts'

const endpoint = 'https://api.meshy.ai/openapi/v2'
const options = { ai_model: 'meshy-7.5', geometry_resolution: '4k', should_texture: true, texture_model: 'meshy-7',
  texture_resolution: '2k', enable_pbr: true, target_formats: ['glb'], target_polycount: 60000 }

export function localReconstruction(req: IncomingMessage) {
  const loopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress || '')
  return Boolean(process.env.MESHY_API_KEY && loopback && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || ''))
}
type Job = { id: string; provider: string | null; state: string; model: string | null; error: string | null; started: number; owner: string | null }
interface Task { id?: string; status?: string; progress?: number; output?: { model_urls?: { glb?: string } } }

export function reconstructionService(db: DatabaseSync, saveMedia: (bytes: Buffer, owner: string) => string, send: typeof fetch = fetch) {
  db.exec('CREATE TABLE IF NOT EXISTS reconstruction (id TEXT PRIMARY KEY, provider TEXT, state TEXT NOT NULL, model TEXT, error TEXT, started INTEGER NOT NULL)')
  if (!db.prepare('PRAGMA table_info(reconstruction)').all().some(c => c.name === 'owner')) db.exec('ALTER TABLE reconstruction ADD COLUMN owner TEXT')
  const row = (id: string) => db.prepare('SELECT * FROM reconstruction WHERE id=?').get(id) as Job | undefined
  const outcome = (job: Job) => ({ id: job.id, state: job.state, model: job.model, error: job.error })
  async function provider(route: string, data?: object): Promise<Task> {
    const res = await send(endpoint + route, {
      method: data ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.MESHY_API_KEY },
      body: data ? JSON.stringify(data) : undefined, signal: AbortSignal.timeout(45000),
    })
    if (!res.ok) throw new RequestError(502, 'The reconstruction provider returned HTTP ' + res.status + '.')
    return res.json()
  }
  async function create(sources: unknown, owner = '') {
    if (!Array.isArray(sources) || sources.length < 1 || sources.length > 4 ||
        sources.some(path => typeof path !== 'string' || !mediaPath.test(path) || path.endsWith('.glb'))) {
      throw new RequestError(422, 'Select one to four uploaded photos of the same sculpture.')
    }
    const id = createHash('sha256').update(JSON.stringify([owner, options, sources])).digest('hex')
    const existing = row(id)
    if (existing && existing.state !== 'failed') return outcome(existing)
    const image_urls = sources.map(path => {
      const record = db.prepare('SELECT bytes FROM media WHERE path=?').get(path) as { bytes: Uint8Array } | undefined
      if (!record || record.bytes.length > 20 * 1024 * 1024) throw new RequestError(422, 'Each reconstruction photo must be available and under 20 MB.')
      return 'data:' + mime[extname(path)] + ';base64,' + Buffer.from(record.bytes).toString('base64')
    })
    db.prepare("INSERT INTO reconstruction(id,state,started,owner) VALUES(?,'starting',?,?) ON CONFLICT(id) DO UPDATE SET state='starting',provider=NULL,error=NULL,started=excluded.started").run(id, Date.now(), owner)
    try {
      const response = await provider('/multi-image-to-3d', { ...options, image_urls })
      if (!response.id) throw new Error('Missing task ID')
      db.prepare("UPDATE reconstruction SET state='working',provider=? WHERE id=?").run(response.id, id)
    } catch (e) {
      // A network failure after submission may already have consumed credits.
      // Only an explicit rejection can safely be submitted again.
      const rejected = e instanceof RequestError && /HTTP 4\d\d\./.test(e.message)
      const message = rejected ? 'Meshy rejected the request. Check the key, credits and source images.' :
        'The provider did not confirm the task. Check the Meshy task history before submitting these images again.'
      db.prepare('UPDATE reconstruction SET state=?,error=? WHERE id=?').run(rejected ? 'failed' : 'unconfirmed', message, id)
    }
    return outcome(row(id)!)
  }
  async function status(id: string, owner = '') {
    const job = row(id)
    if (!job || (job.owner !== null && job.owner !== owner)) throw new RequestError(404, 'Reconstruction not found.')
    if (job.state === 'starting' && Date.now() - job.started > 60000) return { ...outcome(job), state: 'unconfirmed', error: 'Check the Meshy task history. Submission could not be confirmed.' }
    if (job.state !== 'working' || !job.provider) return outcome(job)
    const task = await provider('/tasks/' + encodeURIComponent(job.provider))
    if (['FAILED', 'CANCELED', 'CANCELLED'].includes(task.status || '')) {
      db.prepare("UPDATE reconstruction SET state='failed',error='Meshy could not reconstruct this sculpture.' WHERE id=?").run(id)
    } else if (task.status === 'SUCCEEDED') {
      const link = task.output?.model_urls?.glb
      let url: URL | undefined
      try { if (link) url = new URL(link) } catch { /* invalid model link */ }
      if (!url || url.protocol !== 'https:' || !(url.hostname === 'meshy.ai' || url.hostname.endsWith('.meshy.ai'))) throw new RequestError(502, 'Meshy returned an unavailable model link.')
      const download = await send(url, { redirect: 'error', signal: AbortSignal.timeout(90000) })
      if (!download.ok || !download.body) throw new RequestError(502, 'The reconstructed model could not be downloaded.')
      const chunks: Uint8Array[] = []
      let size = 0
      for await (const chunk of download.body) {
        size += chunk.length
        if (size > 96 * 1024 * 1024) throw new RequestError(413, 'The reconstructed model exceeds the gallery limit.')
        chunks.push(chunk)
      }
      const bytes = Buffer.concat(chunks)
      if (extension(bytes) !== '.glb') throw new RequestError(502, 'The provider returned an invalid model.')
      db.prepare("UPDATE reconstruction SET state='ready',model=? WHERE id=?").run(saveMedia(bytes, owner), id)
    }
    return { ...outcome(row(id)!), progress: Number(task.progress || 0) }
  }
  return { create, status }
}
