import http from 'node:http'
import { createNpmDetector } from './npmDetector.mjs'
import { createServiceMonitor } from './serviceMonitor.mjs'
import { createPackageManager } from './packageManager.mjs'
import { createSettingsStore } from './settingsStore.mjs'
import { HttpError } from './errors.mjs'
import { createRouter, decodePathname } from './router.mjs'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'http://127.0.0.1:5173',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...CORS_HEADERS,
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

function buildRouter({ detector, monitor, packageManager, settingsStore }) {
  return createRouter([
    { method: 'OPTIONS', pattern: '/', handler: () => ({ statusCode: 204, body: {} }) },

    { method: 'GET', pattern: '/api/health', handler: () => ({
      statusCode: 200,
      body: {
        ok: true,
        service: 'npm-local-api',
        pid: process.pid,
        checkedAt: new Date().toISOString(),
      },
    }) },

    { method: 'GET', pattern: '/api/npm/status', handler: async () => ({
      statusCode: 200,
      body: await detector.detect(),
    }) },

    { method: 'GET', pattern: '/api/npm/packages', handler: async () => ({
      statusCode: 200,
      body: await detector.listPackages(),
    }) },

    { method: 'GET', pattern: '/api/npm/registry', handler: async () => ({
      statusCode: 200,
      body: await packageManager.getRegistry(),
    }) },

    { method: 'PUT', pattern: '/api/npm/registry', handler: async ({ request }) => ({
      statusCode: 200,
      body: await packageManager.setRegistry(await readJsonBody(request)),
    }) },

    { method: 'GET', pattern: '/api/npm/packages/search', handler: async ({ url }) => {
      const currentRegistry = url.searchParams.get('registry') ?? (await packageManager.getRegistry()).registry

      return {
        statusCode: 200,
        body: await packageManager.searchPackages({
          query: url.searchParams.get('q') ?? '',
          registry: currentRegistry,
        }),
      }
    } },

    { method: 'POST', pattern: '/api/npm/packages/install', handler: async ({ request }) => {
      const payload = await readJsonBody(request)
      const currentRegistry = payload.registry ?? (await packageManager.getRegistry()).registry

      return {
        statusCode: 200,
        body: await packageManager.installPackage({
          ...payload,
          registry: currentRegistry,
        }),
      }
    } },

    { method: 'POST', pattern: '/api/npm/packages/start', handler: async ({ request }) => ({
      statusCode: 200,
      body: await packageManager.startPackage(await readJsonBody(request)),
    }) },

    { method: 'POST', pattern: '/api/npm/packages/stop', handler: async ({ request }) => ({
      statusCode: 200,
      body: await packageManager.stopPackage(await readJsonBody(request)),
    }) },

    { method: 'POST', pattern: '/api/npm/packages/uninstall', handler: async ({ request }) => ({
      statusCode: 200,
      body: await packageManager.uninstallPackage(await readJsonBody(request)),
    }) },

    { method: 'GET', pattern: '/api/settings', handler: async () => ({
      statusCode: 200,
      body: await settingsStore.getSettings(),
    }) },

    { method: 'PUT', pattern: '/api/settings', handler: async ({ request }) => ({
      statusCode: 200,
      body: await settingsStore.updateSettings(await readJsonBody(request)),
    }) },

    { method: 'POST', pattern: '/api/settings/ignored-packages', handler: async ({ request }) => ({
      statusCode: 200,
      body: await settingsStore.addIgnoredPackage(await readJsonBody(request)),
    }) },

    { method: 'DELETE', pattern: { prefix: '/api/settings/ignored-packages/' }, handler: async ({ params }) => {
      const encodedName = decodePathname(params.tail)
      return {
        statusCode: 200,
        body: await settingsStore.removeIgnoredPackage(decodeURIComponent(encodedName)),
      }
    } },

    { method: 'POST', pattern: '/api/service/start', handler: async () => ({
      statusCode: 200,
      body: await monitor.start(),
    }) },

    { method: 'POST', pattern: '/api/service/stop', handler: () => ({
      statusCode: 200,
      body: monitor.stop(),
    }) },

    { method: 'POST', pattern: '/api/service/refresh', handler: async () => ({
      statusCode: 200,
      body: await monitor.refresh(),
    }) },

    { method: 'GET', pattern: '/api/service/status', handler: () => ({
      statusCode: 200,
      body: monitor.getStatus(),
    }) },
  ])
}

export function createLocalApiServer(options = {}) {
  const detector = options.detector ?? createNpmDetector()
  const monitor = options.monitor ?? createServiceMonitor({ detector })
  const packageManager = options.packageManager ?? createPackageManager({ detector })
  const settingsStore = options.settingsStore ?? createSettingsStore()
  const router = buildRouter({ detector, monitor, packageManager, settingsStore })

  async function dispatch(request, response) {
    const url = parseUrl(request)
    const result = await router.resolve(request, url)

    if (result) {
      sendJson(response, result.statusCode, result.body)
      return
    }

    sendJson(response, 404, { error: 'Not Found' })
  }

  const server = http.createServer(async (request, response) => {
    try {
      await dispatch(request, response)
    } catch (error) {
      const statusCode = error instanceof HttpError ? error.statusCode : error.statusCode ?? 500
      sendJson(response, statusCode, {
        error: statusCode >= 500 ? 'Internal Server Error' : 'Bad Request',
        message: error.message,
      })
    }
  })

  return {
    server,
    handleRequest: dispatch,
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