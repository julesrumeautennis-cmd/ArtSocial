import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createGalleryService } from './server/service.ts'

function localApi(): Plugin {
  return {
    name: 'artsocial-api',
    configureServer(server) {
      const api = createGalleryService()
      server.middlewares.use((req, res, next) => { void api.handle(req, res, next) })
      server.httpServer?.once('close', api.close)
    },
    configurePreviewServer(server) {
      const api = createGalleryService()
      server.middlewares.use((req, res, next) => { void api.handle(req, res, next) })
      server.httpServer.once('close', api.close)
    },
  }
}
export default defineConfig({ plugins: [react(), localApi()] })
