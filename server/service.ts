import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { join, extname } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { catalogue } from '../src/core/catalogue.ts'
import { exhibitionRecord, mediaPath, RequestError } from './contract.ts'
import { accountId, guestVisitor, mayEdit, mediaCookie, mediaAuthorization, ownedMediaPath, publicAssets } from './accounts.ts'
import { extension, mime } from './media.ts'
import { localReconstruction, reconstructionService } from './reconstruction.ts'
import type { Exhibition } from '../src/core/types.ts'

type Row = { document: string; views: number; owner: string | null }
type Next = () => void
function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
  res.end(JSON.stringify(data))
}
async function body(req: IncomingMessage, max: number) {
  if (Number(req.headers['content-length']) > max) throw new RequestError(413, 'This file is too large.')
  const chunks: Buffer[] = []
  let size = 0
  // Keep the socket open long enough to return an actionable 413 for chunked transfers.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > max) { req.resume(); throw new RequestError(413, 'This file is too large.') }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size)
}
const digest = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')
function unpack(row: Row): Exhibition { return { ...JSON.parse(row.document), views: row.views } }

export function createGalleryService(dataDir = process.env.ARTSOCIAL_DATA_DIR || '.art-social') {
  mkdirSync(dataDir, { recursive: true })
  const db = new DatabaseSync(join(dataDir, 'artsocial.sqlite'))
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS exhibitions (id TEXT PRIMARY KEY, document TEXT NOT NULL, owner TEXT, views INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS media (path TEXT PRIMARY KEY, bytes BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS media_access (path TEXT PRIMARY KEY REFERENCES media(path), owner TEXT NOT NULL, visible INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS visits (exhibition TEXT NOT NULL REFERENCES exhibitions(id), visitor TEXT NOT NULL, PRIMARY KEY(exhibition, visitor));
  `)
  db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('visitor-key',?)").run(randomBytes(32).toString('hex'))
  const signingKey = String(db.prepare("SELECT value FROM settings WHERE key='visitor-key'").get()!.value)
  const fetchOne = db.prepare('SELECT document, owner, views FROM exhibitions WHERE id=?')
  const mediaExists = db.prepare('SELECT 1 FROM media WHERE path=?')
  const insertSeed = db.prepare('INSERT INTO exhibitions(id,document,owner) VALUES(?,?,NULL) ON CONFLICT(id) DO UPDATE SET document=excluded.document WHERE exhibitions.owner IS NULL')
  for (const item of catalogue) insertSeed.run(item.id, JSON.stringify(item))
  const assetExists = (uri: string) => mediaPath.test(uri) ? !!mediaExists.get(uri) : existsSync(join('public', uri)) || existsSync(join('dist', uri))

  const access = (uri: string) => db.prepare('SELECT owner,visible FROM media_access WHERE path=?').get(uri) as { owner: string; visible: number } | undefined
  function saveMedia(bytes: Buffer, owner: string, visible = false) {
    const uri = ownedMediaPath(owner, bytes, extension(bytes))
    db.exec('BEGIN IMMEDIATE')
    try {
      if (!mediaExists.get(uri)) {
        const { size } = db.prepare('SELECT coalesce(sum(length(bytes)),0) AS size FROM media').get() as { size: number }
        if (size + bytes.length > Number(process.env.ARTSOCIAL_MEDIA_BUDGET || 2 * 1024 ** 3)) throw new RequestError(507, 'The gallery storage is full.')
        db.prepare('INSERT OR IGNORE INTO media(path,bytes) VALUES(?,?)').run(uri, bytes)
      }
      db.prepare('INSERT INTO media_access(path,owner,visible) VALUES(?,?,?) ON CONFLICT(path) DO UPDATE SET visible=max(visible,excluded.visible)').run(uri, owner, Number(visible))
      db.exec('COMMIT')
    } catch (error) { db.exec('ROLLBACK'); throw error }
    return uri
  }
  const reconstruct = reconstructionService(db, saveMedia)

  async function handle(req: IncomingMessage, res: ServerResponse, next: Next) {
    const path = (req.url || '/').split('?')[0]
    if (!path.startsWith('/api/') && !path.startsWith('/media/')) return next()
    const method = req.method || 'GET'
    try {
      if (!['GET', 'HEAD'].includes(method) && req.headers.origin) {
        let valid = false
        try {
          const origin = new URL(req.headers.origin)
          valid = origin.host === req.headers.host || origin.origin === process.env.ARTSOCIAL_PUBLIC_ORIGIN
        } catch { /* invalid origin */ }
        if (!valid) throw new RequestError(403, 'Open this action from ArtSocial.')
      }
      if (path === '/api/account/media-session' && (method === 'POST' || method === 'DELETE')) {
        const bearer = method === 'POST' ? req.headers.authorization || null : null
        if (method === 'POST') await accountId(bearer)
        res.setHeader('Set-Cookie', mediaCookie(bearer, process.env.ARTSOCIAL_PUBLIC_ORIGIN?.startsWith('https:') === true))
        return json(res, 200, { active: !!bearer })
      }
      if (path === '/api/sculpture/capabilities' && method === 'GET') return json(res, 200, { enabled: false })
      if (path.startsWith('/api/sculpture/jobs')) {
        if (!localReconstruction(req)) throw new RequestError(403, 'Detailed reconstruction requires a configured local studio.')
        if (path === '/api/sculpture/jobs' && method === 'POST') throw new RequestError(403, 'New sculpture reconstruction is unavailable.')
        const owner = await accountId(req.headers.authorization)
        const job = /^\/api\/sculpture\/jobs\/([a-f0-9]{64})$/.exec(path)
        if (job && method === 'GET') return json(res, 200, await reconstruct.status(job[1], owner))
        throw new RequestError(404, 'Reconstruction not found.')
      }
      if (path === '/api/health' && method === 'GET') return json(res, 200, { status: 'ok' })
      if ((method === 'GET' || method === 'HEAD') && mediaPath.test(path)) {
        const permission = access(path)
        if (permission && !permission.visible) {
          const user = await accountId(req.headers.authorization || mediaAuthorization(req.headers.cookie))
          if (user !== permission.owner) throw new RequestError(404, 'File not found.')
        }
        const result = db.prepare('SELECT bytes FROM media WHERE path=?').get(path) as { bytes: Uint8Array } | undefined
        if (!result) throw new RequestError(404, 'File not found.')
        res.writeHead(200, { 'Content-Type': mime[extname(path)], 'Content-Length': result.bytes.length,
          'Cache-Control': permission && !permission.visible ? 'private, no-store' : 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'" })
        return res.end(method === 'HEAD' ? undefined : result.bytes)
      }
      if (method === 'POST' && path === '/api/media/uploads') {
        await accountId(req.headers.authorization)
        return json(res, 200, { direct: true })
      }
      if (method === 'POST' && path === '/api/media') {
        const owner = await accountId(req.headers.authorization)
        const bytes = await body(req, 32 * 1024 * 1024)
        const uri = saveMedia(bytes, owner, req.headers['x-artsocial-avatar'] === 'public')
        return json(res, 201, { url: uri })
      }
      if (method === 'GET' && path === '/api/exhibitions') {
        const rows = db.prepare("SELECT document, views FROM exhibitions ORDER BY views DESC, json_extract(document,'$.updatedAt') DESC, rowid").all()
        return json(res, 200, rows.map(row => unpack(row as Row)))
      }
      const match = /^\/api\/exhibitions\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,79})(\/visits)?$/.exec(path)
      if (!match) throw new RequestError(404, 'Page not found.')
      const [, id, visit] = match
      if (method === 'PUT' && !visit) {
        const owner = await accountId(req.headers.authorization)
        const legacy = req.headers['x-artsocial-editing-key']
        let data: unknown
        const bytes = await body(req, 1024 * 1024)
        try { data = JSON.parse(bytes.toString('utf8')) } catch { throw new RequestError(400, 'The exhibition file is invalid.') }
        db.exec('BEGIN IMMEDIATE')
        try {
          const previous = fetchOne.get(id) as Row | undefined
          if (previous && !mayEdit(previous.owner, owner, typeof legacy === 'string' ? legacy : null)) {
            throw new RequestError(403, 'Only the artist who published this exhibition can change it.')
          }
          const exhibition = { ...exhibitionRecord(data, id, uri => {
            const media = access(uri)
            return assetExists(uri) && (!media || media.owner === owner)
          }), artistId: owner }
          db.prepare('INSERT INTO exhibitions(id,document,owner) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET document=excluded.document, owner=excluded.owner').run(id, JSON.stringify(exhibition), owner)
          const expose = db.prepare('UPDATE media_access SET visible=1 WHERE path=? AND owner=?')
          for (const uri of publicAssets(exhibition)) expose.run(uri, owner)
          db.exec('COMMIT')
          return json(res, previous ? 200 : 201, { ...exhibition, views: previous?.views || 0 })
        } catch (error) { if (db.isTransaction) db.exec('ROLLBACK'); throw error }
      }
      const row = fetchOne.get(id) as Row | undefined
      if (!row) throw new RequestError(404, 'This exhibition has not been published.')
      if (method === 'GET' && !visit) return json(res, 200, unpack(row))
      if (method === 'POST' && visit) {
        const member = req.headers.authorization ? await accountId(req.headers.authorization) : null
        if (member && row.owner === member) return json(res, 200, { views: row.views })
        const guest = guestVisitor(signingKey, req.headers.cookie, req.socket.remoteAddress || 'local')
        if (!member && guest.cookie) res.setHeader('Set-Cookie', guest.cookie)
        const visitor = member || guest.id
        db.exec('BEGIN IMMEDIATE')
        try {
          const inserted = db.prepare('INSERT OR IGNORE INTO visits(exhibition,visitor) VALUES(?,?)').run(id, digest(visitor))
          if (inserted.changes) db.prepare('UPDATE exhibitions SET views=views+1 WHERE id=?').run(id)
          db.exec('COMMIT')
          return json(res, 200, { views: (fetchOne.get(id) as Row).views })
        } catch (error) { db.exec('ROLLBACK'); throw error }
      }
      throw new RequestError(405, 'This action is unavailable.')
    } catch (error) {
      if (res.destroyed) return
      if (error instanceof RequestError) return json(res, error.status, { error: error.message })
      console.error('ArtSocial request failed', error instanceof Error ? error.message : 'Unexpected error')
      return json(res, 500, { error: 'The gallery could not finish this request.' })
    }
  }
  return { handle, close: () => db.close() }
}
