import { spawn } from 'node:child_process'
import { createNpmDetector } from './npmDetector.mjs'
import { createInvocation, runCommand as defaultRunCommand } from './commandRunner.mjs'

class PackageOperationError extends Error {
  constructor(message, statusCode = 400) {
    super(message)
    this.name = 'PackageOperationError'
    this.statusCode = statusCode
  }
}

function ensurePackageName(name) {
  if (typeof name !== 'string' || !/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(name)) {
    throw new PackageOperationError('Invalid npm package name')
  }
}

function ensureRegistry(registry) {
  if (typeof registry !== 'string') {
    throw new PackageOperationError('Invalid npm registry URL')
  }

  try {
    const parsed = new URL(registry)

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Unsupported registry protocol')
    }

    return parsed.toString()
  } catch {
    throw new PackageOperationError('Invalid npm registry URL')
  }
}

function ensureSearchQuery(query) {
  if (typeof query !== 'string' || query.trim().length === 0) {
    throw new PackageOperationError('Search query is required')
  }

  const normalized = query.trim()

  if (normalized.length > 80) {
    throw new PackageOperationError('Search query is too long')
  }

  return normalized
}

function ensureArgs(args = []) {
  if (!Array.isArray(args) || args.some((arg) => typeof arg !== 'string')) {
    throw new PackageOperationError('Package command args must be an array of strings')
  }

  return args
}

function findPackage(packages, name) {
  const found = packages.find((pkg) => pkg.name === name)

  if (!found) {
    throw new PackageOperationError(`Package is not installed globally: ${name}`, 404)
  }

  return found
}

function findBin(pkg, requestedCommand) {
  const bins = pkg.bin ?? []

  if (bins.length === 0) {
    throw new PackageOperationError(`Package ${pkg.name} does not expose a runnable bin command`)
  }

  const selected = requestedCommand
    ? bins.find((bin) => bin.name === requestedCommand)
    : bins[0]

  if (!selected) {
    throw new PackageOperationError(`Command is not declared by package ${pkg.name}: ${requestedCommand}`)
  }

  return selected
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
      const args = ensureArgs(payload.args)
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
