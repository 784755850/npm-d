import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { SettingsStoreError } from './errors.mjs'
import { ensurePackageName, ensureArrayOfPackageNames } from './validators.mjs'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
const defaultSettingsPath = path.join(serverDir, 'data', 'settings.json')

function normalizeSettings(rawSettings, now) {
  return {
    ignoredPackages: ensureArrayOfPackageNames(rawSettings?.ignoredPackages ?? [], SettingsStoreError),
    hideIgnoredPackages: rawSettings?.hideIgnoredPackages ?? true,
    updatedAt: rawSettings?.updatedAt ?? now().toISOString(),
  }
}

export function createSettingsStore(options = {}) {
  const settingsPath = options.settingsPath ?? defaultSettingsPath
  const readSettingsFile = options.readFile ?? readFile
  const writeSettingsFile = options.writeFile ?? writeFile
  const makeDirectory = options.mkdir ?? mkdir
  const now = options.now ?? (() => new Date())

  async function readSettings() {
    try {
      const raw = await readSettingsFile(settingsPath, 'utf8')
      return normalizeSettings(JSON.parse(raw), now)
    } catch (error) {
      if (error?.code === 'ENOENT') {
        return normalizeSettings({}, now)
      }

      if (error instanceof SyntaxError) {
        throw new SettingsStoreError('Settings file contains invalid JSON', 500)
      }

      throw error
    }
  }

  async function writeSettings(settings) {
    await makeDirectory(path.dirname(settingsPath), { recursive: true })
    await writeSettingsFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, 'utf8')
    return settings
  }

  return {
    async getSettings() {
      return readSettings()
    },

    async updateSettings(payload = {}) {
      const current = await readSettings()
      const next = normalizeSettings({
        ignoredPackages: payload.ignoredPackages ?? current.ignoredPackages,
        hideIgnoredPackages: payload.hideIgnoredPackages ?? current.hideIgnoredPackages,
        updatedAt: now().toISOString(),
      }, now)

      return writeSettings(next)
    },

    async addIgnoredPackage(payload = {}) {
      const name = payload.name
      ensurePackageName(name, SettingsStoreError)
      const current = await readSettings()
      const next = normalizeSettings({
        ...current,
        ignoredPackages: [...current.ignoredPackages, name],
        updatedAt: now().toISOString(),
      }, now)

      return writeSettings(next)
    },

    async removeIgnoredPackage(name) {
      ensurePackageName(name, SettingsStoreError)
      const current = await readSettings()
      const next = normalizeSettings({
        ...current,
        ignoredPackages: current.ignoredPackages.filter((packageName) => packageName !== name),
        updatedAt: now().toISOString(),
      }, now)

      return writeSettings(next)
    },
  }
}