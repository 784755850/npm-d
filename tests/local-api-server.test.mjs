import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createLocalApiServer } from '../server/localApiServer.mjs'

async function startTestServer(overrides = {}) {
  const detector = overrides.detector ?? {
    detect: async () => ({
      available: true,
      nodeVersion: 'v20.11.1',
      npmVersion: '10.2.4',
      globalRoot: '/usr/local/lib/node_modules',
      globalPrefix: '/usr/local',
      packageCount: 3,
      checkedAt: '2026-07-09T00:00:00.000Z',
    }),
    listPackages: async () => ({
      available: true,
      globalRoot: '/usr/local/lib/node_modules',
      packages: [
        {
          name: 'vite',
          version: '7.3.6',
          scope: 'global',
          installPath: '/usr/local/lib/node_modules/vite',
          status: 'installed',
          bin: [{ name: 'vite', path: 'bin/vite.js' }],
        },
      ],
      checkedAt: '2026-07-09T00:00:00.000Z',
    }),
  }

  const monitor = overrides.monitor ?? {
    start: async () => ({
      status: 'running',
      startedAt: '2026-07-09T00:00:00.000Z',
      uptimeMs: 0,
      lastScanAt: '2026-07-09T00:00:00.000Z',
      scanIntervalMs: 30000,
      pid: process.pid,
    }),
    getStatus: () => ({
      status: 'running',
      startedAt: '2026-07-09T00:00:00.000Z',
      uptimeMs: 1200,
      lastScanAt: '2026-07-09T00:00:00.000Z',
      scanIntervalMs: 30000,
      pid: process.pid,
    }),
  }

  const packageManager = overrides.packageManager ?? {
    getRegistry: async () => ({
      registry: 'https://registry.npmjs.org/',
    }),
    setRegistry: async (payload) => ({
      registry: payload.registry,
    }),
    searchPackages: async (payload) => ({
      query: payload.query,
      registry: payload.registry,
      packages: [
        {
          name: 'vite',
          version: '7.3.6',
          description: 'Native-ESM powered web dev build tool',
          date: '2026-07-09T00:00:00.000Z',
          npmUrl: 'https://www.npmjs.com/package/vite',
        },
      ],
    }),
    installPackage: async (payload) => ({
      status: 'installed',
      name: payload.name,
      registry: payload.registry,
      installedAt: '2026-07-09T00:00:00.000Z',
    }),
    startPackage: async (payload) => ({
      status: 'running',
      name: payload.name,
      command: payload.command,
      pid: 1234,
      startedAt: '2026-07-09T00:00:00.000Z',
    }),
    stopPackage: async (payload) => ({
      status: 'stopped',
      name: payload.name,
      stoppedAt: '2026-07-09T00:00:00.000Z',
    }),
    uninstallPackage: async (payload) => ({
      status: 'uninstalled',
      name: payload.name,
      uninstalledAt: '2026-07-09T00:00:00.000Z',
    }),
  }

  const settingsStore = overrides.settingsStore ?? {
    getSettings: async () => ({
      ignoredPackages: ['vite'],
      hideIgnoredPackages: true,
      updatedAt: '2026-07-09T00:00:00.000Z',
    }),
    updateSettings: async (payload) => ({
      ignoredPackages: payload.ignoredPackages ?? [],
      hideIgnoredPackages: payload.hideIgnoredPackages ?? true,
      updatedAt: '2026-07-09T00:00:00.000Z',
    }),
    addIgnoredPackage: async (payload) => ({
      ignoredPackages: ['vite', payload.name],
      hideIgnoredPackages: true,
      updatedAt: '2026-07-09T00:00:00.000Z',
    }),
    removeIgnoredPackage: async (name) => ({
      ignoredPackages: ['vite'].filter((packageName) => packageName !== name),
      hideIgnoredPackages: true,
      updatedAt: '2026-07-09T00:00:00.000Z',
    }),
  }

  const api = createLocalApiServer({ detector, monitor, packageManager, settingsStore })
  const { server, port } = await api.listen(0)

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    }),
  }
}

test('GET /api/health returns local api health information', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/health`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.ok, true)
    assert.equal(body.service, 'npm-local-api')
  } finally {
    await api.close()
  }
})

test('GET /api/npm/status returns detected npm environment', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/status`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.available, true)
    assert.equal(body.nodeVersion, 'v20.11.1')
    assert.equal(body.npmVersion, '10.2.4')
    assert.equal(body.packageCount, 3)
  } finally {
    await api.close()
  }
})

test('GET /api/npm/packages returns globally installed npm packages', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/packages`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.available, true)
    assert.equal(body.globalRoot, '/usr/local/lib/node_modules')
    assert.deepEqual(body.packages, [
      {
        name: 'vite',
        version: '7.3.6',
        scope: 'global',
        installPath: '/usr/local/lib/node_modules/vite',
        status: 'installed',
        bin: [{ name: 'vite', path: 'bin/vite.js' }],
      },
    ])
  } finally {
    await api.close()
  }
})

test('GET /api/npm/registry returns current npm registry', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/registry`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(body, { registry: 'https://registry.npmjs.org/' })
  } finally {
    await api.close()
  }
})

test('PUT /api/npm/registry updates npm registry', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    packageManager: {
      getRegistry: async () => ({ registry: 'https://registry.npmjs.org/' }),
      setRegistry: async (payload) => {
        payloadSeen = payload
        return { registry: payload.registry }
      },
      searchPackages: async () => ({ packages: [] }),
      installPackage: async () => ({ status: 'installed' }),
      startPackage: async () => ({ status: 'running' }),
      stopPackage: async () => ({ status: 'stopped' }),
      uninstallPackage: async () => ({ status: 'uninstalled' }),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/registry`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registry: 'https://registry.npmmirror.com/' }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { registry: 'https://registry.npmmirror.com/' })
    assert.deepEqual(body, { registry: 'https://registry.npmmirror.com/' })
  } finally {
    await api.close()
  }
})

test('GET /api/npm/packages/search searches packages with query and registry', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    packageManager: {
      getRegistry: async () => ({ registry: 'https://registry.npmjs.org/' }),
      setRegistry: async () => ({ registry: 'https://registry.npmjs.org/' }),
      searchPackages: async (payload) => {
        payloadSeen = payload
        return {
          query: payload.query,
          registry: payload.registry,
          packages: [{ name: 'vite', version: '7.3.6', description: '', date: '', npmUrl: '' }],
        }
      },
      installPackage: async () => ({ status: 'installed' }),
      startPackage: async () => ({ status: 'running' }),
      stopPackage: async () => ({ status: 'stopped' }),
      uninstallPackage: async () => ({ status: 'uninstalled' }),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/packages/search?q=vite&registry=${encodeURIComponent('https://registry.npmmirror.com/')}`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, {
      query: 'vite',
      registry: 'https://registry.npmmirror.com/',
    })
    assert.equal(body.packages[0].name, 'vite')
  } finally {
    await api.close()
  }
})

test('POST /api/npm/packages/install installs a global npm package', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    packageManager: {
      getRegistry: async () => ({ registry: 'https://registry.npmjs.org/' }),
      setRegistry: async () => ({ registry: 'https://registry.npmjs.org/' }),
      searchPackages: async () => ({ packages: [] }),
      installPackage: async (payload) => {
        payloadSeen = payload
        return {
          status: 'installed',
          name: payload.name,
          registry: payload.registry,
          installedAt: '2026-07-09T00:00:00.000Z',
        }
      },
      startPackage: async () => ({ status: 'running' }),
      stopPackage: async () => ({ status: 'stopped' }),
      uninstallPackage: async () => ({ status: 'uninstalled' }),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/packages/install`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '@vue/cli', registry: 'https://registry.npmjs.org/' }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { name: '@vue/cli', registry: 'https://registry.npmjs.org/' })
    assert.equal(body.status, 'installed')
    assert.equal(body.name, '@vue/cli')
  } finally {
    await api.close()
  }
})

test('POST /api/npm/packages/start starts an installed package command', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    packageManager: {
      startPackage: async (payload) => {
        payloadSeen = payload
        return {
          status: 'running',
          name: payload.name,
          command: payload.command,
          pid: 4321,
          startedAt: '2026-07-09T00:00:00.000Z',
        }
      },
      stopPackage: async () => ({ status: 'stopped' }),
      uninstallPackage: async () => ({ status: 'uninstalled' }),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/packages/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'vite', command: 'vite', args: ['--host', '127.0.0.1'] }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { name: 'vite', command: 'vite', args: ['--host', '127.0.0.1'] })
    assert.equal(body.status, 'running')
    assert.equal(body.pid, 4321)
  } finally {
    await api.close()
  }
})

test('POST /api/npm/packages/stop stops a package process started by this app', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    packageManager: {
      startPackage: async () => ({ status: 'running' }),
      stopPackage: async (payload) => {
        payloadSeen = payload
        return {
          status: 'stopped',
          name: payload.name,
          stoppedAt: '2026-07-09T00:00:00.000Z',
        }
      },
      uninstallPackage: async () => ({ status: 'uninstalled' }),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/packages/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'vite' }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { name: 'vite' })
    assert.equal(body.status, 'stopped')
  } finally {
    await api.close()
  }
})

test('POST /api/npm/packages/uninstall uninstalls only after package name confirmation', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    packageManager: {
      startPackage: async () => ({ status: 'running' }),
      stopPackage: async () => ({ status: 'stopped' }),
      uninstallPackage: async (payload) => {
        payloadSeen = payload
        return {
          status: 'uninstalled',
          name: payload.name,
          uninstalledAt: '2026-07-09T00:00:00.000Z',
        }
      },
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/npm/packages/uninstall`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'vite', confirmName: 'vite' }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { name: 'vite', confirmName: 'vite' })
    assert.equal(body.status, 'uninstalled')
  } finally {
    await api.close()
  }
})

test('GET /api/settings returns persisted local settings', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/settings`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(body, {
      ignoredPackages: ['vite'],
      hideIgnoredPackages: true,
      updatedAt: '2026-07-09T00:00:00.000Z',
    })
  } finally {
    await api.close()
  }
})

test('PUT /api/settings updates ignored package settings', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    settingsStore: {
      getSettings: async () => ({ ignoredPackages: [], hideIgnoredPackages: true, updatedAt: 'old' }),
      updateSettings: async (payload) => {
        payloadSeen = payload
        return {
          ignoredPackages: payload.ignoredPackages,
          hideIgnoredPackages: payload.hideIgnoredPackages,
          updatedAt: '2026-07-09T00:00:00.000Z',
        }
      },
      addIgnoredPackage: async () => ({}),
      removeIgnoredPackage: async () => ({}),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ignoredPackages: ['vite'], hideIgnoredPackages: false }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { ignoredPackages: ['vite'], hideIgnoredPackages: false })
    assert.equal(body.hideIgnoredPackages, false)
    assert.deepEqual(body.ignoredPackages, ['vite'])
  } finally {
    await api.close()
  }
})

test('POST /api/settings/ignored-packages adds a package to the ignore list', async () => {
  let payloadSeen = null
  const api = await startTestServer({
    settingsStore: {
      getSettings: async () => ({ ignoredPackages: [], hideIgnoredPackages: true, updatedAt: 'old' }),
      updateSettings: async () => ({}),
      addIgnoredPackage: async (payload) => {
        payloadSeen = payload
        return {
          ignoredPackages: ['vite'],
          hideIgnoredPackages: true,
          updatedAt: '2026-07-09T00:00:00.000Z',
        }
      },
      removeIgnoredPackage: async () => ({}),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/settings/ignored-packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'vite' }),
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.deepEqual(payloadSeen, { name: 'vite' })
    assert.deepEqual(body.ignoredPackages, ['vite'])
  } finally {
    await api.close()
  }
})

test('DELETE /api/settings/ignored-packages/:name removes a package from the ignore list', async () => {
  let packageNameSeen = null
  const api = await startTestServer({
    settingsStore: {
      getSettings: async () => ({ ignoredPackages: ['vite'], hideIgnoredPackages: true, updatedAt: 'old' }),
      updateSettings: async () => ({}),
      addIgnoredPackage: async () => ({}),
      removeIgnoredPackage: async (packageName) => {
        packageNameSeen = packageName
        return {
          ignoredPackages: [],
          hideIgnoredPackages: true,
          updatedAt: '2026-07-09T00:00:00.000Z',
        }
      },
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/settings/ignored-packages/%40scope%2Ftool`, {
      method: 'DELETE',
    })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(packageNameSeen, '@scope/tool')
    assert.deepEqual(body.ignoredPackages, [])
  } finally {
    await api.close()
  }
})

test('POST /api/service/start starts the local monitor service', async () => {
  let startCalls = 0
  const api = await startTestServer({
    monitor: {
      start: async () => {
        startCalls += 1
        return {
          status: 'running',
          startedAt: '2026-07-09T00:00:00.000Z',
          uptimeMs: 0,
          lastScanAt: '2026-07-09T00:00:00.000Z',
          scanIntervalMs: 30000,
          pid: process.pid,
        }
      },
      getStatus: () => ({ status: 'stopped', uptimeMs: 0, scanIntervalMs: 30000 }),
    },
  })

  try {
    const response = await fetch(`${api.baseUrl}/api/service/start`, { method: 'POST' })
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(startCalls, 1)
    assert.equal(body.status, 'running')
    assert.equal(body.pid, process.pid)
  } finally {
    await api.close()
  }
})

test('GET /api/service/status returns current monitor state', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/service/status`)
    const body = await response.json()

    assert.equal(response.status, 200)
    assert.equal(body.status, 'running')
    assert.equal(body.uptimeMs, 1200)
  } finally {
    await api.close()
  }
})

test('unknown api routes return json 404', async () => {
  const api = await startTestServer()

  try {
    const response = await fetch(`${api.baseUrl}/api/missing`)
    const body = await response.json()

    assert.equal(response.status, 404)
    assert.equal(body.error, 'Not Found')
  } finally {
    await api.close()
  }
})
