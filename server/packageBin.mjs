// Helpers for parsing and selecting the executable entry points of an
// installed npm package. The npm registry stores `bin` either as a
// single path string or as `{ name: path }` map; both shapes are
// normalized into `{ name, path }[]` so downstream code can iterate
// uniformly.

import path from 'node:path'
import { readFile } from 'node:fs/promises'
import { PackageOperationError } from './errors.mjs'

export function parseBinEntries(bin) {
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

export async function readBinFromPackageJson(installPath, readPackageJson = readFile) {
  try {
    const rawPackageJson = await readPackageJson(path.join(installPath, 'package.json'), 'utf8')
    const parsed = JSON.parse(rawPackageJson)
    return parseBinEntries(parsed.bin)
  } catch {
    return []
  }
}

export function findBin(pkg, requestedCommand, ErrorClass = PackageOperationError) {
  const bins = pkg.bin ?? []

  if (bins.length === 0) {
    throw new ErrorClass(`Package ${pkg.name} does not expose a runnable bin command`)
  }

  const selected = requestedCommand
    ? bins.find((bin) => bin.name === requestedCommand)
    : bins[0]

  if (!selected) {
    throw new ErrorClass(`Command is not declared by package ${pkg.name}: ${requestedCommand}`)
  }

  return selected
}