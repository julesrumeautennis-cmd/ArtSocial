import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { BlobPreconditionFailedError, del, get, issueSignedToken, list, presignUrl, put } from '@vercel/blob'
import { catalogue } from '../src/core/catalogue.ts'
import type { Exhibition } from '../src/core/types.ts'
import { exhibitionRecord, RequestError } from './contract.ts'
import { accountId, guestVisitor, mayEdit, ownedMediaPath, publicAssets } from './accounts.ts'
import { extension, mime } from './media.ts'

const access = 'private' as const
export const maxUpload = 32 * 1024 * 1024
const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex')
const editions = new Map(catalogue.map(item => [item.id, item]))
const museumImages = new Set(catalogue.flatMap(item => item.artworks.map(work => work.image)))
const base = process.env.VERCEL_ENV === 'production' ? 'production/' :
  'preview/' + digest(process.env.VERCEL_GIT_COMMIT_REF || process.env.VERCEL_URL || 'development').slice(0, 24) + '/'

async function read(path: string, max = Infinity) {
  const item = await get(base + path, { access, useCache: false })
  if (!item || item.statusCode !== 200) return null
  if (item.blob.size > max) {
    await item.stream.cancel()
    throw new RequestError(413, 'This file is too large.')
  }
  return { bytes: Buffer.from(await new Response(item.stream).arrayBuffer()), etag: item.blob.etag }
}

async function entries(prefix: string) {
  const blobs: { path: string; size: number }[] = []
  let cursor: string | undefined
  do {
    const page = await list({ prefix: base + prefix, cursor, limit: 1000 })
    for (const blob of page.blobs) blobs.push({ path: blob.pathname.slice(base.length), size: blob.size })
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return blobs
}

// Create-only on first write and compare-and-swap on subsequent revisions.
// A losing writer repeats its ownership, capacity or visitor check on fresh data.
async function update(path: string, change: (previous: Buffer | null) => Buffer | null) {
  for (let attempt = 0; attempt < 7; attempt++) {
    const previous = await read(path)
    const next = change(previous?.bytes ?? null)
    if (!next) return false
    try {
      await put(base + path, next, { access, addRandomSuffix: false, ifMatch: previous?.etag,
        allowOverwrite: !!previous, contentType: path.endsWith('.json') ? 'application/json' : 'application/octet-stream' })
      return !previous
    } catch (error) {
      const collision = error instanceof BlobPreconditionFailedError ||
        (!previous && error instanceof Error && /already exists/i.test(error.message))
      if (!collision) throw error
      await delay(25 * (attempt + 1) + Math.random() * 40)
    }
  }
  throw new RequestError(503, 'The gallery is busy. Try again in a moment.')
}

type MediaEntry = number | { size: number; owner: string; visible: boolean }
type MediaIndex = Record<string, MediaEntry>
const indexPath = 'media-index.json'
function mediaIndex(bytes?: Buffer | null): MediaIndex { return bytes ? JSON.parse(bytes.toString()) : {} }
function checkCapacity(index: MediaIndex, bytes: number) {
  const budget = Number(process.env.ARTSOCIAL_MEDIA_BUDGET || 2 * 1024 ** 3)
  if (Object.values(index).reduce<number>((total, entry) => total + (typeof entry === 'number' ? entry : entry.size), 0) + bytes > budget) {
    throw new RequestError(507, 'The gallery storage is full.')
  }
}

export async function saveMedia(bytes: Buffer, owner: string, visible = false) {
  if (bytes.length > maxUpload) throw new RequestError(413, 'This file is too large.')
  const ext = extension(bytes)
  const uri = ownedMediaPath(owner, bytes, ext)
  const index = mediaIndex((await read(indexPath))?.bytes)
  const existing = index[uri]
  if (existing && (!visible || typeof existing === 'number' || existing.visible)) return uri
  if (!existing) checkCapacity(index, bytes.length)
  const key = base + uri.slice(1)
  await put(key, bytes, { access, addRandomSuffix: false, allowOverwrite: true, contentType: mime[ext] })
  try {
    await update(indexPath, previous => {
      const latest = mediaIndex(previous)
      const stored = latest[uri]
      if (stored && (!visible || typeof stored === 'number' || stored.visible)) return null
      if (!stored) checkCapacity(latest, bytes.length)
      latest[uri] = { size: bytes.length, owner, visible }
      return Buffer.from(JSON.stringify(latest))
    })
  } catch (error) {
    // The index only grows. A rejected object can never concurrently acquire a reservation.
    if (error instanceof RequestError && error.status === 507) await del(key)
    throw error
  }
  return uri
}

export async function beginUpload(size: unknown, owner: string) {
  if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 1) throw new RequestError(400, 'Choose a file to upload.')
  if (size > maxUpload) throw new RequestError(413, 'This file is too large.')
  const id = randomUUID()
  const pathname = base + 'incoming/' + owner + '/' + id
  const limits = { maximumSizeInBytes: size, allowedContentTypes: ['application/octet-stream'] }
  const token = await issueSignedToken({ pathname, operations: ['put'], validUntil: Date.now() + 600_000, ...limits })
  const { presignedUrl } = await presignUrl(token, { access, pathname, operation: 'put', ...limits,
    addRandomSuffix: false, allowOverwrite: false, ttlDays: 1 })
  return { id, uploadUrl: presignedUrl }
}

export async function finishUpload(id: string, owner: string, visible = false) {
  const path = 'incoming/' + owner + '/' + id
  const item = await read(path, maxUpload)
  if (!item) throw new RequestError(404, 'The upload has expired. Choose the file again.')
  try { return await saveMedia(item.bytes, owner, visible) }
  finally {
    // Uploads also expire automatically if the browser disconnects or deletion has to wait.
    await del(base + path).catch(() => undefined)
  }
}

export async function mediaUrl(uri: string, operation: 'get' | 'head', authorization?: string | null) {
  const index = mediaIndex((await read(indexPath))?.bytes)
  const entry = index[uri]
  if (!entry) throw new RequestError(404, 'File not found.')
  if (typeof entry !== 'number' && !entry.visible && (await accountId(authorization)) !== entry.owner) throw new RequestError(404, 'File not found.')
  const pathname = base + uri.slice(1)
  const token = await issueSignedToken({ pathname, operations: [operation], validUntil: Date.now() + 600_000 })
  return (await presignUrl(token, { access, pathname, operation })).presignedUrl
}

type StoredExhibition = { owner: string; document: Exhibition }
function documentPath(id: string) { return 'exhibitions/' + id + '.json' }
async function publicDocument(id: string) {
  const seed = editions.get(id)
  if (seed) return seed
  const stored = await read(documentPath(id))
  if (!stored) throw new RequestError(404, 'This exhibition has not been published.')
  return (JSON.parse(stored.bytes.toString()) as StoredExhibition).document
}

// Shard unique visitor digests by their leading digit. Blob sizes give an exact count
// without downloading visitor identities or rewriting the exhibition on each visit.
async function viewCounts(id?: string) {
  const counts = new Map<string, number>()
  for (const entry of await entries(id ? 'visits/' + id + '/' : 'visits/')) {
    const key = entry.path.split('/')[1]
    counts.set(key, (counts.get(key) ?? 0) + entry.size / 32)
  }
  return counts
}

export async function published(id: string) {
  const [document, counts] = await Promise.all([publicDocument(id), viewCounts(id)])
  return { ...document, views: counts.get(id) ?? 0 }
}
export async function publishedList() {
  const [stored, counts] = await Promise.all([entries('exhibitions/'), viewCounts()])
  const documents = await Promise.all(stored.map(({ path }) => publicDocument(path.slice('exhibitions/'.length, -5))))
  return [...catalogue, ...documents].map(item => ({ ...item, views: counts.get(item.id) ?? 0 }))
    .sort((a, b) => b.views - a.views || b.updatedAt.localeCompare(a.updatedAt))
}
export async function publish(id: string, owner: string, legacy: string | null, value: unknown) {
  const forbidden = () => new RequestError(403, 'Only the artist who published this exhibition can change it.')
  if (editions.has(id)) throw forbidden()
  const index = mediaIndex((await read(indexPath))?.bytes)
  const document = { ...exhibitionRecord(value, id, uri => {
    const stored = index[uri]
    return museumImages.has(uri) || !!stored && (typeof stored === 'number' || stored.owner === owner)
  }), artistId: owner }
  const created = await update(documentPath(id), previous => {
    const stored: StoredExhibition | undefined = previous ? JSON.parse(previous.toString()) : undefined
    if (stored && !mayEdit(stored.owner, owner, legacy)) throw forbidden()
    return Buffer.from(JSON.stringify({ document, owner }))
  })
  const assets = [...publicAssets(document)]
  if (assets.some(uri => typeof index[uri] === 'object' && !index[uri].visible)) {
    await update(indexPath, previous => {
      const latest = mediaIndex(previous)
      for (const uri of assets) {
        const entry = latest[uri]
        if (entry && typeof entry === 'object' && entry.owner === owner) entry.visible = true
      }
      return Buffer.from(JSON.stringify(latest))
    })
  }
  return { created, document: { ...document, views: (await viewCounts(id)).get(id) ?? 0 } }
}
let visitorKey: Promise<string> | undefined
async function loadVisitorKey() {
  await update('visitor-key', previous => previous ? null : randomBytes(32))
  const stored = await read('visitor-key')
  if (!stored) throw new RequestError(503, 'Visitor counts are temporarily unavailable.')
  return stored.bytes.toString('hex')
}
export async function recordVisit(id: string, member: string | null, cookie: string | null, network: string) {
  const item = await publicDocument(id)
  if (member && item.artistId === member) return { views: (await viewCounts(id)).get(id) || 0, cookie: null }
  visitorKey ??= loadVisitorKey().catch(error => { visitorKey = undefined; throw error })
  const guest = guestVisitor(await visitorKey, cookie, network)
  const hash = createHash('sha256').update(member || guest.id).digest()
  await update('visits/' + id + '/' + hash.toString('hex')[0], previous => {
    if (previous) {
      for (let offset = 0; offset < previous.length; offset += hash.length) {
        if (previous.subarray(offset, offset + hash.length).equals(hash)) return null
      }
      return Buffer.concat([previous, hash])
    }
    return hash
  })
  return { views: (await viewCounts(id)).get(id) ?? 0, cookie: member ? null : guest.cookie }
}
