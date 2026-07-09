import { spawn } from 'node:child_process'
import { createNpmDetector } from './npmDetector.mjs'
import { createInvocation, runCommand as defaultRunCommand } from './commandRunner.mjs'
import { PackageOperationError } from './errors.mjs'
import {
  ensurePackageName,
  ensureRegistry,
  ensureSearchQuery,
  ensureStringArgs,
} from './validators.mjs'
import { findBin } from './packageBin.mjs'

function findPackage(packages, name) {
  const found = packages.find((pkg) => pkg.name === name)

  if (!found) {
    throw new PackageOperationError(`Package is not installed globally: ${name}`, 404)
  }

  return found
}

function parseSearchResults(rawJson, query, registry) {
  let parsed

  try {
    parsed = JSON.parse(rawJson)
  } catch {
    throw new PackageOperationError('Unable to parse npm search results', 502)
  }

  const packages = Array.isArray(parsed) ? parsed : []

  return {
    query,
    registry,
    packages: packages
      .filter((pkg) => typeof pkg?.name === 'string')
      .map((pkg) => ({
        name: pkg.name,
        version: typeof pkg.version === 'string' ? pkg.version : '',
        description: typeof pkg.description === 'string' ? pkg.description : '',
        date: typeof pkg.date === 'string' ? pkg.date : '',
        npmUrl: typeof pkg.links?.npm === 'string' ? pkg.links.npm : `https://www.npmjs.com/package/${pkg.name}`,
      })),
  }
}

export function createPackageManager(options = {}) {
  const detector = options.detector ?? createNpmDetector()
  const runCommand = options.runCommand ?? defaultRunCommand
  const spawnProcess = options.spawnProcess ?? spawn
  const now = options.now ?? (() => new Date())
  const running = new Map()

  return {
    async getRegistry() {
      const result = await runCommand('npm', ['config', 'get', 'registry'])

      return {
        registry: ensureRegistry(result.stdout.trim()),
      }
    },

    async setRegistry(payload = {}) {
      const registry = ensureRegistry(payload.registry)
      await runCommand('npm', ['config', 'set', 'registry', registry])

      return { registry }
    },

    async searchPackages(payload = {}) {
      const query = ensureSearchQuery(payload.query)
      const registry = ensureRegistry(payload.registry)
      const result = await runCommand('npm', ['search', query, '--json', '--registry', registry])

      return parseSearchResults(result.stdout, query, registry)
    },

    async installPackage(payload = {}) {
      const name = payload.name
      ensurePackageName(name)
      const registry = ensureRegistry(payload.registry)

      await runCommand('npm', ['install', '-g', name, '--registry', registry])

      return {
        status: 'installed',
        name,
        registry,
        installedAt: now().toISOString(),
      }
    },

    async startPackage(payload = {}) {
      const name = payload.name
      ensurePackageName(name)
      const args = ensureStringArgs(payload.args)
      const packageList = await detector.listPackages()
      const pkg = findPackage(packageList.packages ?? [], name)
      const bin = findBin(pkg, payload.command)
      const command = bin.name

      if (running.has(name)) {
        return running.get(name).record
      }

      const invocation = createInvocation('npm', ['exec', '-g', '--', command, ...args])
      const child = spawnProcess(invocation.command, invocation.args, {
        windowsHide: true,
        stdio: 'ignore',
      })
      child.unref?.()

      const record = {
        status: 'running',
        name,
        command,
        pid: child.pid,
        startedAt: now().toISOString(),
      }

      running.set(name, { child, record })
      child.once?.('exit', () => {
        running.delete(name)
      })

      return record
    },

    async stopPackage(payload = {}) {
      const name = payload.name
      ensurePackageName(name)
      const tracked = running.get(name)

      if (!tracked) {
        throw new PackageOperationError(`No running process tracked for package: ${name}`, 404)
      }

      tracked.child.kill('SIGTERM')
      running.delete(name)

      return {
        status: 'stopped',
        name,
        stoppedAt: now().toISOString(),
      }
    },

    async uninstallPackage(payload = {}) {
      const name = payload.name
      ensurePackageName(name)

      if (payload.confirmName !== name) {
        throw new PackageOperationError('Package name confirmation does not match')
      }

      if (running.has(name)) {
        throw new PackageOperationError(`Stop package before uninstalling: ${name}`, 409)
      }

      await runCommand('npm', ['uninstall', '-g', name])

      return {
        status: 'uninstalled',
        name,
        uninstalledAt: now().toISOString(),
      }
    },
  }
}