import { createHash, randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { BlobPreconditionFailedError, del, get, issueSignedToken, list, presignUrl, put } from '@vercel/blob'
import { catalogue } from '../src/core/catalogue.ts'
import type { Exhibition } from '../src/core/types.ts'
import { exhibitionRecord, RequestError } from './contract.ts'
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

type MediaIndex = Record<string, number>
const indexPath = 'media-index.json'
function mediaIndex(bytes?: Buffer | null): MediaIndex { return bytes ? JSON.parse(bytes.toString()) : {} }
function checkCapacity(index: MediaIndex, bytes: number) {
  const budget = Number(process.env.ARTSOCIAL_MEDIA_BUDGET || 2 * 1024 ** 3)
  if (Object.values(index).reduce((total, n) => total + n, 0) + bytes > budget) {
    throw new RequestError(507, 'The gallery storage is full.')
  }
}

export async function saveMedia(bytes: Buffer) {
  if (bytes.length > maxUpload) throw new RequestError(413, 'This file is too large.')
  const ext = extension(bytes)
  const uri = '/media/' + digest(bytes) + ext
  const index = mediaIndex((await read(indexPath))?.bytes)
  if (index[uri]) return uri
  checkCapacity(index, bytes.length)
  const key = base + uri.slice(1)
  await put(key, bytes, { access, addRandomSuffix: false, allowOverwrite: true, contentType: mime[ext] })
  try {
    await update(indexPath, previous => {
      const latest = mediaIndex(previous)
      if (latest[uri]) return null
      checkCapacity(latest, bytes.length)
      latest[uri] = bytes.length
      return Buffer.from(JSON.stringify(latest))
    })
  } catch (error) {
    // The index only grows. A rejected object can never concurrently acquire a reservation.
    if (error instanceof RequestError && error.status === 507) await del(key)
    throw error
  }
  return uri
}

export async function beginUpload(size: unknown) {
  if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 1) throw new RequestError(400, 'Choose a file to upload.')
  if (size > maxUpload) throw new RequestError(413, 'This file is too large.')
  const id = randomUUID()
  const pathname = base + 'incoming/' + id
  const limits = { maximumSizeInBytes: size, allowedContentTypes: ['application/octet-stream'] }
  const token = await issueSignedToken({ pathname, operations: ['put'], validUntil: Date.now() + 600_000, ...limits })
  const { presignedUrl } = await presignUrl(token, { access, pathname, operation: 'put', ...limits,
    addRandomSuffix: false, allowOverwrite: false, ttlDays: 1 })
  return { id, uploadUrl: presignedUrl }
}

export async function finishUpload(id: string) {
  const path = 'incoming/' + id
  const item = await read(path, maxUpload)
  if (!item) throw new RequestError(404, 'The upload has expired. Choose the file again.')
  try { return await saveMedia(item.bytes) }
  finally {
    // Uploads also expire automatically if the browser disconnects or deletion has to wait.
    await del(base + path).catch(() => undefined)
  }
}

export async function mediaUrl(uri: string, operation: 'get' | 'head') {
  const index = mediaIndex((await read(indexPath))?.bytes)
  if (!index[uri]) throw new RequestError(404, 'File not found.')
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
export async function publish(id: string, secret: string, value: unknown) {
  const forbidden = () => new RequestError(403, 'Only the original artist browser can change this exhibition.')
  if (editions.has(id)) throw forbidden()
  const index = mediaIndex((await read(indexPath))?.bytes)
  const document = exhibitionRecord(value, id, uri => museumImages.has(uri) || !!index[uri])
  const owner = digest(secret)
  const created = await update(documentPath(id), previous => {
    if (previous && (JSON.parse(previous.toString()) as StoredExhibition).owner !== owner) throw forbidden()
    return Buffer.from(JSON.stringify({ document, owner }))
  })
  return { created, document: { ...document, views: (await viewCounts(id)).get(id) ?? 0 } }
}
export async function recordVisit(id: string, cookie: string) {
  await publicDocument(id)
  const hash = createHash('sha256').update(cookie).digest()
  await update('visits/' + id + '/' + hash.toString('hex')[0], previous => {
    if (previous) {
      for (let offset = 0; offset < previous.length; offset += hash.length) {
        if (previous.subarray(offset, offset + hash.length).equals(hash)) return null
      }
      return Buffer.concat([previous, hash])
    }
    return hash
  })
  return (await viewCounts(id)).get(id) ?? 0
}
