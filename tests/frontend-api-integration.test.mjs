import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('vite proxies api requests to the local Node api service', async () => {
  const source = await readProjectFile('vite.config.ts')

  assert.match(source, /proxy:\s*\{/)
  assert.match(source, /'\/api':\s*\{/)
  assert.match(source, /target:\s*'http:\/\/127\.0\.0\.1:4174'/)
})

test('frontend api client calls npm status and service monitor endpoints', async () => {
  const source = await readProjectFile('src/services/localApi.ts')

  assert.match(source, /fetchJson<.*>\('\/api\/npm\/status'\)/)
  assert.match(source, /fetchJson<.*>\('\/api\/service\/start',\s*\{\s*method:\s*'POST'\s*\}\)/)
  assert.match(source, /fetchJson<.*>\('\/api\/service\/status'\)/)
})

test('frontend api client exposes npm registry search and install endpoints', async () => {
  const source = await readProjectFile('src/services/localApi.ts')

  assert.match(source, /export interface NpmRegistryResponse/)
  assert.match(source, /export interface NpmPackageSearchResult/)
  assert.match(source, /export interface NpmPackageSearchResponse/)
  assert.match(source, /export interface InstallNpmPackagePayload/)
  assert.match(source, /export function getNpmRegistry\(\)/)
  assert.match(source, /fetchJson<NpmRegistryResponse>\('\/api\/npm\/registry'\)/)
  assert.match(source, /export function updateNpmRegistry\(payload: NpmRegistryResponse\)/)
  assert.match(source, /fetchJson<NpmRegistryResponse>\('\/api\/npm\/registry',\s*\{/)
  assert.match(source, /export function searchNpmPackages\(/)
  assert.match(source, /fetchJson<NpmPackageSearchResponse>\(`\/api\/npm\/packages\/search\?/)
  assert.match(source, /export function installNpmPackage\(payload: InstallNpmPackagePayload\)/)
  assert.match(source, /fetchJson<NpmPackageInstallResult>\('\/api\/npm\/packages\/install'/)
})

test('dashboard loads local api status and starts monitor through component events', async () => {
  const source = await readProjectFile('src/views/NpmServiceDashboard.vue')

  assert.match(source, /onMounted\(\(\) => \{/)
  assert.match(source, /void loadInitialState\(\)/)
  assert.match(source, /getNpmStatus\(\)/)
  assert.match(source, /await startServiceMonitor\(\)/)
  assert.match(source, /@start="startService"/)
  assert.match(source, /:metrics="metrics"/)
})
