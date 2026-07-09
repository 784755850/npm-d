import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSettingsStore } from '../server/settingsStore.mjs'

test('settings store returns default settings when the settings file does not exist', async () => {
  const store = createSettingsStore({
    readFile: async () => {
      const error = new Error('missing')
      error.code = 'ENOENT'
      throw error
    },
    writeFile: async () => {},
    mkdir: async () => {},
    now: () => new Date('2026-07-09T00:00:00.000Z'),
  })

  const settings = await store.getSettings()

  assert.deepEqual(settings, {
    ignoredPackages: [],
    hideIgnoredPackages: true,
    updatedAt: '2026-07-09T00:00:00.000Z',
  })
})

test('settings store persists updated settings with sorted unique ignored packages', async () => {
  let writtenJson = null
  const store = createSettingsStore({
    readFile: async () => JSON.stringify({
      ignoredPackages: ['vite'],
      hideIgnoredPackages: true,
      updatedAt: '2026-07-08T00:00:00.000Z',
    }),
    writeFile: async (_path, contents) => {
      writtenJson = contents
    },
    mkdir: async () => {},
    now: () => new Date('2026-07-09T00:00:00.000Z'),
  })

  const settings = await store.updateSettings({
    ignoredPackages: ['@scope/tool', 'vite', 'vite'],
    hideIgnoredPackages: false,
  })

  assert.deepEqual(settings, {
    ignoredPackages: ['@scope/tool', 'vite'],
    hideIgnoredPackages: false,
    updatedAt: '2026-07-09T00:00:00.000Z',
  })
  assert.deepEqual(JSON.parse(writtenJson), settings)
})

test('settings store adds and removes ignored packages safely', async () => {
  let currentFile = JSON.stringify({
    ignoredPackages: ['vite'],
    hideIgnoredPackages: true,
    updatedAt: '2026-07-08T00:00:00.000Z',
  })

  const store = createSettingsStore({
    readFile: async () => currentFile,
    writeFile: async (_path, contents) => {
      currentFile = contents
    },
    mkdir: async () => {},
    now: () => new Date('2026-07-09T00:00:00.000Z'),
  })

  const afterAdd = await store.addIgnoredPackage({ name: '@scope/tool' })
  assert.deepEqual(afterAdd.ignoredPackages, ['@scope/tool', 'vite'])

  const afterRemove = await store.removeIgnoredPackage('@scope/tool')
  assert.deepEqual(afterRemove.ignoredPackages, ['vite'])
})

test('settings store rejects invalid npm package names', async () => {
  const store = createSettingsStore({
    readFile: async () => JSON.stringify({
      ignoredPackages: [],
      hideIgnoredPackages: true,
      updatedAt: '2026-07-08T00:00:00.000Z',
    }),
    writeFile: async () => {},
    mkdir: async () => {},
  })

  await assert.rejects(
    () => store.addIgnoredPackage({ name: '../bad' }),
    /Invalid npm package name/,
  )
})
