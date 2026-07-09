import { runCommand as defaultRunCommand } from './commandRunner.mjs'
import path from 'node:path'
import { readFile } from 'node:fs/promises'

function trimOutput(result) {
  return result.stdout.trim()
}

function parseBinEntries(bin) {
  if (!bin) {
    return []
  }

  if (typeof bin === 'string') {
    return [{ name: null, path: bin }]
  }

  return Object.entries(bin).map(([name, binPath]) => ({
    name,
    path: binPath,
  }))
}

async function readBinFromPackageJson(readPackageJson, installPath) {
  try {
    const rawPackageJson = await readPackageJson(path.join(installPath, 'package.json'))
    const parsed = JSON.parse(rawPackageJson)
    return parseBinEntries(parsed.bin)
  } catch {
    return []
  }
}

async function parsePackages(rawJson, globalRoot, readPackageJson) {
  try {
    const parsed = JSON.parse(rawJson)
    const packages = await Promise.all(Object.entries(parsed.dependencies ?? {})
      .map(async ([name, details]) => {
        const installPath = path.join(globalRoot, name)
        const binEntries = parseBinEntries(details?.bin)
        const bin = binEntries.length > 0
          ? binEntries
          : await readBinFromPackageJson(readPackageJson, installPath)

        return {
          name,
          version: details?.version ?? 'unknown',
          scope: 'global',
          installPath,
          status: 'installed',
          bin: bin.map((entry) => ({
          name: entry.name ?? name,
          path: entry.path,
          })),
        }
      }))

    return packages.sort((left, right) => left.name.localeCompare(right.name))
  } catch {
    return []
  }
}

export function createNpmDetector(options = {}) {
  const runCommand = options.runCommand ?? defaultRunCommand
  const readPackageJson = options.readPackageJson ?? ((packageJsonPath) => readFile(packageJsonPath, 'utf8'))
  const now = options.now ?? (() => new Date())

  return {
    async detect() {
      const checkedAt = now().toISOString()
      let nodeVersion = null

      try {
        nodeVersion = trimOutput(await runCommand('node', ['--version']))
        const npmVersion = trimOutput(await runCommand('npm', ['--version']))
        const globalRoot = trimOutput(await runCommand('npm', ['root', '-g']))
        const globalPrefix = trimOutput(await runCommand('npm', ['prefix', '-g']))
        const packageList = await runCommand('npm', ['list', '-g', '--depth=0', '--json'])
        const packages = await parsePackages(packageList.stdout, globalRoot, readPackageJson)

        return {
          available: true,
          nodeVersion,
          npmVersion,
          globalRoot,
          globalPrefix,
          packageCount: packages.length,
          checkedAt,
        }
      } catch (error) {
        return {
          available: false,
          nodeVersion,
          npmVersion: null,
          globalRoot: null,
          globalPrefix: null,
          packageCount: 0,
          checkedAt,
          error: error.message,
        }
      }
    },

    async listPackages() {
      const checkedAt = now().toISOString()

      try {
        const globalRoot = trimOutput(await runCommand('npm', ['root', '-g']))
        const packageList = await runCommand('npm', ['list', '-g', '--depth=0', '--json'])

        return {
          available: true,
          globalRoot,
          packages: await parsePackages(packageList.stdout, globalRoot, readPackageJson),
          checkedAt,
        }
      } catch (error) {
        return {
          available: false,
          globalRoot: null,
          packages: [],
          checkedAt,
          error: error.message,
        }
      }
    },
  }
}
