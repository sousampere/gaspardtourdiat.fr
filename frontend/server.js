import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import http from 'node:http'
import https from 'node:https'

// Serveur de production : sert le build Vite (`frontend/dist`) et fait suivre
// `/api` et `/uploads` à l'API Express. C'est ce que lance `make up`.
//
// Compression et cache sont gérés ici :
//  - brotli (puis gzip) à la volée pour le HTML/CSS/JS/JSON/SVG, pré-compressé
//    une fois et mis en cache en mémoire ;
//  - les assets de `/assets/` ont un nom haché → cache immuable d'un an ;
//  - `index.html` n'est jamais mis en cache (pour que les nouveaux hashes
//    soient vus immédiatement).
// HTTPS si le certificat mkcert existe (comme le serveur de dev), sinon HTTP.

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(HERE, 'dist')
const CERT_DIR = path.resolve(HERE, 'certs')

const HOST = process.env.HOST || '0.0.0.0'
const PORT = Number(process.env.PORT || process.env.WEB_PORT || 443)
const API_TARGET = process.env.API_TARGET || 'http://localhost:4000'
// TLS=off → HTTP simple (ex. derrière Caddy/nginx qui termine le TLS). Sinon,
// HTTPS dès qu'un certificat local mkcert est présent dans frontend/certs/.
const USE_TLS = process.env.TLS !== 'off'
const CERT_FILE = path.join(CERT_DIR, 'localhost.pem')
const KEY_FILE = path.join(CERT_DIR, 'localhost-key.pem')

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('✗ Build introuvable (frontend/dist). Lance `npm run build` d’abord.')
  process.exit(1)
}

const COMPRESSIBLE = /\.(html|css|js|mjs|json|svg|xml|txt|webmanifest)$/i
const compressCache = new Map()

async function compressed(file, type) {
  const key = `${file}:${type}`
  if (compressCache.has(key)) return compressCache.get(key)
  const raw = await fs.promises.readFile(file)
  let body = raw
  if (type === 'br') body = await import('node:zlib').then((z) => z.brotliCompressSync(raw))
  else if (type === 'gzip') body = await import('node:zlib').then((z) => z.gzipSync(raw))
  compressCache.set(key, body)
  return body
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
}

function sendStatic(req, res, file, { cacheControl, status = 200 }) {
  const ext = path.extname(file).toLowerCase()
  const accept = req.headers['accept-encoding'] || ''
  const isCompressible = COMPRESSIBLE.test(file) || ext === ''

  const doSend = async () => {
    res.setHeader('Cache-Control', cacheControl)
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream')
    res.setHeader('Vary', 'Accept-Encoding')
    if (isCompressible) {
      if (/\bbr\b/.test(accept)) {
        const body = await compressed(file, 'br')
        res.setHeader('Content-Encoding', 'br')
        res.setHeader('Content-Length', body.length)
        res.statusCode = status
        return res.end(req.method === 'HEAD' ? undefined : body)
      }
      if (/\bgzip\b/.test(accept)) {
        const body = await compressed(file, 'gzip')
        res.setHeader('Content-Encoding', 'gzip')
        res.setHeader('Content-Length', body.length)
        res.statusCode = status
        return res.end(req.method === 'HEAD' ? undefined : body)
      }
    }
    const stat = fs.statSync(file)
    res.setHeader('Content-Length', stat.size)
    res.statusCode = status
    if (req.method === 'HEAD') return res.end()
    fs.createReadStream(file).pipe(res)
  }
  doSend().catch(() => {
    if (!res.headersSent) res.statusCode = 500
    res.end('Erreur de lecture du fichier.')
  })
}

function proxy(req, res) {
  const target = new URL(API_TARGET)
  const upstream = http.request(
    {
      hostname: target.hostname,
      port: target.port || 80,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: target.host },
    },
    (up) => {
      res.writeHead(up.statusCode || 502, up.headers)
      up.pipe(res)
    },
  )
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'API injoignable.' }))
  })
  req.pipe(upstream)
}

function handler(req, res) {
  const url = decodeURIComponent((req.url || '/').split('?')[0])

  if (url.startsWith('/api') || url.startsWith('/uploads')) return proxy(req, res)
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' })
    return res.end()
  }

  // Assets hachés → cache long ; le reste (favicon, manifest…) → cache court.
  const assetFile = path.join(DIST, url)
  const inAssets = url.startsWith('/assets/')

  if (url !== '/' && fs.existsSync(assetFile) && fs.statSync(assetFile).isFile()) {
    return sendStatic(req, res, assetFile, {
      cacheControl: inAssets ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
    })
  }

  // Repli SPA : /admin, /projets… renvoient l'index.
  return sendStatic(req, res, path.join(DIST, 'index.html'), {
    cacheControl: 'no-cache',
  })
}

const hasCerts = USE_TLS && fs.existsSync(CERT_FILE) && fs.existsSync(KEY_FILE)
const server = hasCerts
  ? https.createServer(
      { cert: fs.readFileSync(CERT_FILE), key: fs.readFileSync(KEY_FILE) },
      handler,
    )
  : http.createServer(handler)

server.listen(PORT, HOST, () => {
  const scheme = hasCerts ? 'https' : 'http'
  const shown = HOST === '0.0.0.0' || HOST === '::' ? 'localhost' : HOST
  console.log(`Site (prod) → ${scheme}://${shown}:${PORT}  ·  API proxy → ${API_TARGET}`)
})
