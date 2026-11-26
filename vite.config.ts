import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vite'

/** Vite base `/tammi_cv/` 404s without trailing slash — redirect for convenience. */
function redirectBaseWithoutSlash(): Plugin {
  const basePath = '/tammi_cv'
  return {
    name: 'redirect-base-without-slash',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === basePath || req.url?.startsWith(`${basePath}?`)) {
          const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
          res.statusCode = 302
          res.setHeader('Location', `${basePath}/${qs}`)
          res.end()
          return
        }
        next()
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === basePath || req.url?.startsWith(`${basePath}?`)) {
          const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
          res.statusCode = 302
          res.setHeader('Location', `${basePath}/${qs}`)
          res.end()
          return
        }
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), redirectBaseWithoutSlash()],
  base: '/tammi_cv/',
})
