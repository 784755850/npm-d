import http from 'node:http'
import { createNpmDetector } from './npmDetector.mjs'
import { createServiceMonitor } from './serviceMonitor.mjs'
import { createPackageManager } from './packageManager.mjs'
import { createSettingsStore } from './settingsStore.mjs'

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': 'http://127.0.0.1:5173',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  response.end(JSON.stringify(body))
}

function parseUrl(request) {
  return new URL(request.url ?? '/', 'http://127.0.0.1')
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = ''

    request.on('data', (chunk) => {
      body += chunk

      if (body.length > 1024 * 1024) {
        reject(new Error('Request body is too large'))
        request.destroy()
      }
    })

    request.on('end', () => {
      if (!body) {
        resolve({})
        return
      }

      try {
        resolve(JSON.parse(body))
      } catch {
        reject(new Error('Invalid JSON request body'))
      }
    })

    request.on('error', reject)
  })
}

export function createLocalApiServer(options = {}) {
  const detector = options.detector ?? createNpmDetector()
  const monitor = options.monitor ?? createServiceMonitor({ detector })
  const packageManager = options.packageManager ?? createPackageManager({ detector })
  const settingsStore = options.settingsStore ?? createSettingsStore()

  const server = http.createServer(async (request, response) => {
    await handleRequest(request, response)
  })

  async function handleRequest(request, response) {
    const url = parseUrl(request)

    try {
      if (request.method === 'OPTIONS') {
        sendJson(response, 204, {})
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/health') {
        sendJson(response, 200, {
          ok: true,
          service: 'npm-local-api',
          pid: process.pid,
          checkedAt: new Date().toISOString(),
        })
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/npm/status') {
        sendJson(response, 200, await detector.detect())
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/npm/packages') {
        sendJson(response, 200, await detector.listPackages())
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/npm/registry') {
        sendJson(response, 200, await packageManager.getRegistry())
        return
      }

      if (request.method === 'PUT' && url.pathname === '/api/npm/registry') {
        sendJson(response, 200, await packageManager.setRegistry(await readJsonBody(request)))
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/npm/packages/search') {
        const currentRegistry = url.searchParams.get('registry') ?? (await packageManager.getRegistry()).registry

        sendJson(response, 200, await packageManager.searchPackages({
          query: url.searchParams.get('q') ?? '',
          registry: currentRegistry,
        }))
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/npm/packages/install') {
        const payload = await readJsonBody(request)
        const currentRegistry = payload.registry ?? (await packageManager.getRegistry()).registry

        sendJson(response, 200, await packageManager.installPackage({
          ...payload,
          registry: currentRegistry,
        }))
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/npm/packages/start') {
        sendJson(response, 200, await packageManager.startPackage(await readJsonBody(request)))
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/npm/packages/stop') {
        sendJson(response, 200, await packageManager.stopPackage(await readJsonBody(request)))
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/npm/packages/uninstall') {
        sendJson(response, 200, await packageManager.uninstallPackage(await readJsonBody(request)))
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/settings') {
        sendJson(response, 200, await settingsStore.getSettings())
        return
      }

      if (request.method === 'PUT' && url.pathname === '/api/settings') {
        sendJson(response, 200, await settingsStore.updateSettings(await readJsonBody(request)))
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/settings/ignored-packages') {
        sendJson(response, 200, await settingsStore.addIgnoredPackage(await readJsonBody(request)))
        return
      }

      if (request.method === 'DELETE' && url.pathname.startsWith('/api/settings/ignored-packages/')) {
        const encodedName = url.pathname.slice('/api/settings/ignored-packages/'.length)
        sendJson(response, 200, await settingsStore.removeIgnoredPackage(decodeURIComponent(encodedName)))
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/service/start') {
        sendJson(response, 200, await monitor.start())
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/service/stop') {
        sendJson(response, 200, monitor.stop())
        return
      }

      if (request.method === 'POST' && url.pathname === '/api/service/refresh') {
        sendJson(response, 200, await monitor.refresh())
        return
      }

      if (request.method === 'GET' && url.pathname === '/api/service/status') {
        sendJson(response, 200, monitor.getStatus())
        return
      }

      sendJson(response, 404, { error: 'Not Found' })
    } catch (error) {
      const statusCode = error.statusCode ?? 500
      sendJson(response, statusCode, {
        error: statusCode >= 500 ? 'Internal Server Error' : 'Bad Request',
        message: error.message,
      })
    }
  }

  return {
    server,
    handleRequest,
    listen(port = options.port ?? 4174, host = options.host ?? '127.0.0.1') {
      return new Promise((resolve, reject) => {
        server.once('error', reject)
        server.listen(port, host, () => {
          server.off('error', reject)
          const address = server.address()
          resolve({
            server,
            host,
            port: typeof address === 'object' && address ? address.port : port,
          })
        })
      })
    },
  }
}
