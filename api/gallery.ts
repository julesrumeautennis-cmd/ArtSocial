import { randomBytes } from 'node:crypto'
import { mediaPath, RequestError } from '../server/contract.ts'
import { beginUpload, finishUpload, maxUpload, mediaUrl, publish, published, publishedList, recordVisit, saveMedia } from '../server/cloud-store.ts'

function json(value: unknown, status = 200, headers?: HeadersInit) {
  return Response.json(value, { status, headers: {
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers,
  } })
}
async function body(req: Request, max: number) {
  if (Number(req.headers.get('content-length')) > max) throw new RequestError(413, 'This file is too large.')
  const bytes = Buffer.from(await req.arrayBuffer())
  if (bytes.length > max) throw new RequestError(413, 'This file is too large.')
  return bytes
}
async function jsonBody(req: Request, max: number) {
  const bytes = await body(req, max)
  try { return JSON.parse(bytes.toString('utf8')) }
  catch { throw new RequestError(400, 'Invalid request data.') }
}

export default {
  async fetch(req: Request) {
    try {
      const url = new URL(req.url)
      const path = url.searchParams.has('route') ? '/' + url.searchParams.get('route') : url.pathname
      const method = req.method
      if (!['GET', 'HEAD'].includes(method)) {
        const origin = req.headers.get('origin')
        if (origin && origin !== url.origin) throw new RequestError(403, 'Open this action from ArtSocial.')
      }
      if (path === '/api/health' && method === 'GET') return json({ status: 'ok' })
      if (path === '/api/sculpture/capabilities' && method === 'GET') return json({ enabled: false })
      if (path.startsWith('/api/sculpture/jobs')) throw new RequestError(403, 'Detailed reconstruction requires a configured local studio.')
      if (mediaPath.test(path) && (method === 'GET' || method === 'HEAD')) {
        return new Response(null, { status: 307, headers: { 'Cache-Control': 'no-store',
          Location: await mediaUrl(path, method === 'GET' ? 'get' : 'head') } })
      }
      if (path === '/api/media' && method === 'POST') return json({ url: await saveMedia(await body(req, maxUpload)) }, 201)
      if (path === '/api/media/uploads' && method === 'POST') return json(await beginUpload((await jsonBody(req, 256))?.size), 201)
      const upload = /^\/api\/media\/uploads\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.exec(path)
      if (upload && method === 'POST') return json({ url: await finishUpload(upload[1]) }, 201)
      if (method === 'GET' && path === '/api/exhibitions') return json(await publishedList())
      const match = /^\/api\/exhibitions\/([a-zA-Z0-9][a-zA-Z0-9_-]{0,79})(\/visits)?$/.exec(path)
      if (!match) throw new RequestError(404, 'Page not found.')
      const [, id, visits] = match
      if (method === 'GET' && !visits) return json(await published(id))
      if (method === 'PUT' && !visits) {
        const secret = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization') || '')?.[1]
        if (!secret) throw new RequestError(403, 'The editing key is missing from this browser.')
        const result = await publish(id, secret, await jsonBody(req, 1024 * 1024))
        return json(result.document, result.created ? 201 : 200)
      }
      if (method === 'POST' && visits) {
        const existing = /(?:^|;\s*)artsocial_visitor=([a-f0-9]{48})(?:;|$)/.exec(req.headers.get('cookie') || '')?.[1]
        const visitor = existing || randomBytes(24).toString('hex')
        const views = await recordVisit(id, visitor)
        return json({ views }, 200, existing ? {} : { 'Set-Cookie': 'artsocial_visitor=' + visitor + '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=31536000' })
      }
      throw new RequestError(405, 'This action is unavailable.')
    } catch (error) {
      if (error instanceof RequestError) return json({ error: error.message }, error.status)
      console.error('ArtSocial hosted request failed', error instanceof Error ? error.name : 'Unexpected error')
      return json({ error: 'The gallery could not finish this request.' }, 500)
    }
  },
}
