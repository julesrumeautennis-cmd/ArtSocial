import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createGalleryService } from './service.ts'
import { mime } from './media.ts'

export function startServer(port: number, dataDir?: string, host = '0.0.0.0') {
  const api = createGalleryService(dataDir)
  const root = resolve('dist')
  const server = createServer((req, res) => {
    void api.handle(req, res, () => {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return }
      let url: string
      try { url = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname) }
      catch { res.writeHead(400).end(); return }
      const isRoute = /^\/(?:|explore|profile|studio\/[\w-]+|visit\/[\w-]+)\/?$/.test(url)
      const file = isRoute ? resolve(root, 'index.html') : resolve(root, '.' + url)
      if (!file.startsWith(root + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) { res.writeHead(404).end(); return }
      res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff',
        'Cache-Control': url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
        'Referrer-Policy': 'strict-origin-when-cross-origin' })
      if (req.method === 'HEAD') res.end()
      else createReadStream(file).on('error', () => res.destroy()).pipe(res)
    })
  })
  server.on('close', api.close)
  server.listen(port, host)
  return server
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = startServer(Number(process.env.PORT || 4173), undefined, process.env.HOST || '0.0.0.0')
  server.once('listening', () => console.log('ArtSocial is listening on port', (server.address() as { port: number }).port))
  process.once('SIGTERM', () => server.close())
  process.once('SIGINT', () => server.close())
}
