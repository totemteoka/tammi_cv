const http = require('http')
const fs = require('fs')
const path = require('path')

const root = path.resolve(process.env.WEB_ROOT || 'C:\\thechien\\web')
const port = Number(process.env.WEB_PORT || 80)

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json',
  '.webp': 'image/webp',
}

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8' })
  res.end(body)
}

const server = http.createServer((req, res) => {
  try {
    let u = decodeURIComponent((req.url || '/').split('?')[0])
    if (u === '/') u = '/index.html'
    if (u.endsWith('/')) u += 'index.html'

    let file = path.join(root, u.replace(/^\//, '').replace(/\//g, path.sep))
    if (!file.startsWith(root)) return send(res, 403, 'Forbidden')

    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const spa = path.join(root, 'tammi_cv', 'index.html')
      if (u.toLowerCase().startsWith('/tammi_cv') && fs.existsSync(spa)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        return fs.createReadStream(spa).pipe(res)
      }
      return send(res, 404, 'Not Found')
    }

    const ext = path.extname(file).toLowerCase()
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  } catch (e) {
    send(res, 500, String(e && e.stack ? e.stack : e))
  }
})

server.on('error', (err) => {
  console.error('[serve-web80] listen error:', err)
  process.exit(1)
})

server.listen(port, '0.0.0.0', () => {
  console.log(`[serve-web80] listening on http://0.0.0.0:${port} root=${root}`)
})
