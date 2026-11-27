/**
 * BACKUP: serve SPA under /tammi_cv on the SAME host:port as a reverse front,
 * OR run ONLY if API is elsewhere. Default binds :8080 to avoid killing API :4000.
 *
 * Prefer Start-Web80-Always.ps1 on :80.
 * To attach into Express API instead: set WEB_STATIC_ROOT and rebuild server (see app.ts).
 *
 * Usage (VPS PowerShell):
 *   $env:WEB_ROOT='C:\thechien\web\tammi_cv'
 *   $env:PORT='8080'
 *   node C:\tammi_cv\serve-spa-on-api-port.js
 * Then open http://164.68.110.85:8080/tammi_cv/cms
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = process.env.WEB_ROOT || 'C:\\thechien\\web\\tammi_cv';
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const PREFIX = '/tammi_cv';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

const indexHtml = path.join(ROOT, 'index.html');

const server = http.createServer((req, res) => {
  try {
    let u = decodeURIComponent((req.url || '/').split('?')[0]);
    if (u === '/' || u === '') {
      res.writeHead(302, { Location: PREFIX + '/' });
      return res.end();
    }
    if (!u.toLowerCase().startsWith(PREFIX)) {
      res.writeHead(404);
      return res.end('Not Found (expect ' + PREFIX + ')');
    }
    let rel = u.slice(PREFIX.length) || '/';
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(ROOT, rel.replace(/^\/+/, '')));
    if (!file.startsWith(path.normalize(ROOT + path.sep)) && file !== path.normalize(ROOT)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      if (fs.existsSync(indexHtml)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        return fs.createReadStream(indexHtml).pipe(res);
      }
      res.writeHead(404);
      return res.end('Not Found');
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    res.writeHead(500);
    res.end(String(e && e.message ? e.message : e));
  }
});

server.on('error', (err) => {
  console.error('LISTEN_FAIL', err.code || '', err.message || err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('OK SPA http://' + HOST + ':' + PORT + PREFIX + '/  root=' + ROOT);
});
