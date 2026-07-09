// Single-port entry point used by `npm run package:exe`.
// Embeds the local Node API and the Vite static `dist/` output behind
// one HTTP listener so that the published EXE only needs a single port
// and no additional runtime files on disk.
//
// Resource resolution:
//   - In dev (`node scripts/start-exe.mjs`) it reads from `../dist`.
//   - In a SEA build (esbuild bundles everything into `sea-entry.cjs`)
//     `process.isSea === true` and the bundle includes an
//     `embedded-dist.cjs` module produced by `scripts/build-sea.mjs`.
//     The script extracts those files to a per-user cache directory on
//     first start.

const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const crypto = require('node:crypto')

// `EMBEDDED_DIST` is provided by the SEA bundle's banner (see
// scripts/build-sea.mjs) and is `null` when this file is executed
// directly during development.

let createLocalApiServer
if (process.isSea) {
  // SEA bundle path: esbuild inlines `../server/localApiServer.mjs` into
  // sea-entry.cjs so the require resolves to the bundled copy.
  createLocalApiServer = require('../server/localApiServer.mjs').createLocalApiServer
} else {
  createLocalApiServer = require('../server/localApiServer.mjs').createLocalApiServer
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

function parseArgs(argv) {
  const args = { port: 4173, host: '127.0.0.1' }

  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i]
    if (token === '--port' && argv[i + 1]) {
      args.port = Number.parseInt(argv[i + 1], 10)
      i += 1
    } else if (token === '--host' && argv[i + 1]) {
      args.host = argv[i + 1]
      i += 1
    }
  }

  if (Number.isNaN(args.port)) {
    args.port = 4173
  }

  return args
}

function resolveDevDistDir() {
  // Dev runs place this file at scripts/start-exe.mjs, so dist/ sits
  // one level up from the package root.
  return path.resolve(__dirname, '..', 'dist')
}

function extractEmbeddedDist(targetDir) {
  if (!Array.isArray(EMBEDDED_DIST)) {
    throw new Error('SEA bundle is missing embedded-dist payload')
  }
  fs.mkdirSync(targetDir, { recursive: true })
  for (const entry of EMBEDDED_DIST) {
    const targetPath = path.join(targetDir, entry.path)
    fs.mkdirSync(path.dirname(targetPath), { recursive: true })
    const buffer = Buffer.from(entry.contentBase64, 'base64')
    fs.writeFileSync(targetPath, buffer)
  }
}

function resolveSeaDistDir() {
  const cacheRoot = path.join(os.homedir(), '.npm-service-manager', 'runtime')
  const manifestHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(EMBEDDED_DIST.map((e) => e.path)))
    .digest('hex')
    .slice(0, 16)
  const targetDir = path.join(cacheRoot, manifestHash, 'dist')
  const sentinel = path.join(targetDir, '.extracted')
  if (!fs.existsSync(sentinel)) {
    extractEmbeddedDist(targetDir)
    fs.writeFileSync(sentinel, new Date().toISOString())
  }
  return targetDir
}

function distDir() {
  return process.isSea ? resolveSeaDistDir() : resolveDevDistDir()
}

async function sendFile(filePath, response) {
  try {
    const body = fs.readFileSync(filePath)
    const type = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream'
    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': body.length,
    })
    response.end(body)
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Not Found')
  }
}

async function serveStaticFile(distDirectory, urlPathname, response) {
  let relative = urlPathname === '/' ? '/index.html' : urlPathname
  const targetPath = path.join(distDirectory, decodeURIComponent(relative))

  if (!targetPath.startsWith(distDirectory)) {
    response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Forbidden')
    return
  }

  if (fs.existsSync(targetPath)) {
    const stats = fs.statSync(targetPath)
    if (stats.isDirectory()) {
      await sendFile(path.join(targetPath, 'index.html'), response)
      return
    }
    await sendFile(targetPath, response)
    return
  }

  if (!path.extname(targetPath)) {
    await sendFile(path.join(distDirectory, 'index.html'), response)
    return
  }

  response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  response.end('Not Found')
}

async function main() {
  const args = parseArgs(process.argv)
  const distDirectory = distDir()
  const api = createLocalApiServer({ port: args.port, host: args.host })

  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')

    if (url.pathname.startsWith('/api/')) {
      await api.handleRequest(request, response)
      return
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
      response.end('Method Not Allowed')
      return
    }

    await serveStaticFile(distDirectory, url.pathname, response)
  })

  server.listen(args.port, args.host, () => {
    const address = server.address()
    const port = typeof address === 'object' && address ? address.port : args.port
    console.log(`npm-service-manager ${process.isSea ? 'exe' : 'dev'} ready`)
    console.log(`- web:       http://${args.host}:${port}/`)
    console.log(`- api:       http://${args.host}:${port}/api/health`)
    if (process.isSea) {
      console.log(`- runtime:   ${distDirectory}`)
    }
  })

  function shutdown() {
    server.close(() => process.exit(0))
  }

  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
}

main().catch((error) => {
  console.error(error.message ?? error)
  process.exitCode = 1
})