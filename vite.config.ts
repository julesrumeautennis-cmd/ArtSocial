import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { accountConfigScript } from './server/account-config.ts'
import { createGalleryService } from './server/service.ts'

function localApi(): Plugin {
  return {
    name: 'artsocial-api',
    configureServer(server) {
      const api = createGalleryService()
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] === '/account-config.js') {
          res.writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' }).end(accountConfigScript())
        } else void api.handle(req, res, next)
      })
      server.httpServer?.once('close', api.close)
    },
    configurePreviewServer(server) {
      const api = createGalleryService()
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] === '/account-config.js') {
          res.writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store' }).end(accountConfigScript())
        } else void api.handle(req, res, next)
      })
      server.httpServer.once('close', api.close)
    },
  }
}
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_SUPABASE_', 'SUPABASE_'])
  for (const [key, value] of Object.entries(env)) process.env[key] ??= value
  return { plugins: [react(), localApi()] }
})
