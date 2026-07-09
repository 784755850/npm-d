// Shared input validation helpers for the local API. Each helper either
// returns the normalized value or throws a domain-specific HttpError so
// the API layer can map it directly to a status code.

import { PackageOperationError, SettingsStoreError } from './errors.mjs'

const PACKAGE_NAME_PATTERN = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i

export function ensurePackageName(name, ErrorClass = PackageOperationError) {
  if (typeof name !== 'string' || !PACKAGE_NAME_PATTERN.test(name)) {
    throw new ErrorClass('Invalid npm package name')
  }
}

export function ensureRegistry(registry, ErrorClass = PackageOperationError) {
  if (typeof registry !== 'string') {
    throw new ErrorClass('Invalid npm registry URL')
  }

  try {
    const parsed = new URL(registry)

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Unsupported registry protocol')
    }

    return parsed.toString()
  } catch {
    throw new ErrorClass('Invalid npm registry URL')
  }
}

export function ensureSearchQuery(query, ErrorClass = PackageOperationError) {
  if (typeof query !== 'string' || query.trim().length === 0) {
    throw new ErrorClass('Search query is required')
  }

  const normalized = query.trim()

  if (normalized.length > 80) {
    throw new ErrorClass('Search query is too long')
  }

  return normalized
}

export function ensureStringArgs(args = [], ErrorClass = PackageOperationError) {
  if (!Array.isArray(args) || args.some((arg) => typeof arg !== 'string')) {
    throw new ErrorClass('Package command args must be an array of strings')
  }

  return args
}

export function ensureArrayOfPackageNames(packages, ErrorClass = SettingsStoreError) {
  if (!Array.isArray(packages)) {
    throw new ErrorClass('ignoredPackages must be an array')
  }

  for (const packageName of packages) {
    ensurePackageName(packageName, ErrorClass)
  }

  return Array.from(new Set(packages)).sort((left, right) => left.localeCompare(right))
}