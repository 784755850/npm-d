export interface LocalNpmStatus {
  available: boolean
  nodeVersion: string | null
  npmVersion: string | null
  globalRoot: string | null
  globalPrefix: string | null
  packageCount: number
  checkedAt: string
  error?: string
}

export interface LocalServiceStatus {
  status: 'running' | 'stopped' | 'starting' | 'error'
  startedAt: string | null
  uptimeMs: number
  lastScanAt: string | null
  scanIntervalMs: number
  pid?: number
  environment?: LocalNpmStatus | null
  error?: string
}

export interface InstalledNpmPackage {
  name: string
  version: string
  scope: 'global'
  installPath: string
  status: 'installed' | 'error'
  bin: Array<{
    name: string
    path: string
  }>
}

export interface InstalledPackageListResponse {
  available: boolean
  globalRoot: string | null
  packages: InstalledNpmPackage[]
  checkedAt: string
  error?: string
}

export interface NpmRegistryResponse {
  registry: string
}

export interface NpmPackageSearchResult {
  name: string
  version: string
  description: string
  date: string
  npmUrl: string
}

export interface NpmPackageSearchResponse {
  query: string
  registry: string
  packages: NpmPackageSearchResult[]
}

export interface PackageProcessResult {
  status: 'running' | 'stopped' | 'uninstalled'
  name: string
  command?: string
  pid?: number
  startedAt?: string
  stoppedAt?: string
  uninstalledAt?: string
}

export interface StartInstalledPackagePayload {
  name: string
  command: string
  args?: string[]
}

export interface PackageNamePayload {
  name: string
}

export interface UninstallInstalledPackagePayload {
  name: string
  confirmName: string
}

export interface InstallNpmPackagePayload {
  name: string
  registry: string
}

export interface NpmPackageInstallResult {
  status: 'installed'
  name: string
  registry: string
  installedAt: string
}

export interface LocalSettings {
  ignoredPackages: string[]
  hideIgnoredPackages: boolean
  updatedAt: string
}

export interface UpdateLocalSettingsPayload {
  ignoredPackages?: string[]
  hideIgnoredPackages?: boolean
}

export interface IgnoredPackagePayload {
  name: string
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init)

  if (!response.ok) {
    throw new Error(`Local API request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

type HttpBody = unknown

function jsonInit(method: 'POST' | 'PUT' | 'DELETE', body?: HttpBody): RequestInit {
  const init: RequestInit = { method }

  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' }
    init.body = JSON.stringify(body)
  }

  return init
}

function sendJson<T>(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: HttpBody): Promise<T> {
  return fetchJson<T>(path, jsonInit(method, body))
}

export function getNpmStatus() {
  return fetchJson<LocalNpmStatus>('/api/npm/status')
}

export function getInstalledPackages() {
  return fetchJson<InstalledPackageListResponse>('/api/npm/packages')
}

export function getNpmRegistry() {
  return fetchJson<NpmRegistryResponse>('/api/npm/registry')
}

export function updateNpmRegistry(payload: NpmRegistryResponse) {
  return sendJson<NpmRegistryResponse>('/api/npm/registry', 'PUT', payload)
}

export function searchNpmPackages(query: string, registry: string) {
  const params = new URLSearchParams({ q: query, registry })

  return fetchJson<NpmPackageSearchResponse>(`/api/npm/packages/search?${params.toString()}`)
}

export function installNpmPackage(payload: InstallNpmPackagePayload) {
  return sendJson<NpmPackageInstallResult>('/api/npm/packages/install', 'POST', payload)
}

export function startInstalledPackage(payload: StartInstalledPackagePayload) {
  return sendJson<PackageProcessResult>('/api/npm/packages/start', 'POST', payload)
}

export function stopInstalledPackage(payload: PackageNamePayload) {
  return sendJson<PackageProcessResult>('/api/npm/packages/stop', 'POST', payload)
}

export function uninstallInstalledPackage(payload: UninstallInstalledPackagePayload) {
  return sendJson<PackageProcessResult>('/api/npm/packages/uninstall', 'POST', payload)
}

export function getLocalSettings() {
  return fetchJson<LocalSettings>('/api/settings')
}

export function updateLocalSettings(payload: UpdateLocalSettingsPayload) {
  return sendJson<LocalSettings>('/api/settings', 'PUT', payload)
}

export function addIgnoredPackage(payload: IgnoredPackagePayload) {
  return sendJson<LocalSettings>('/api/settings/ignored-packages', 'POST', payload)
}

export function removeIgnoredPackage(name: string) {
  return sendJson<LocalSettings>(`/api/settings/ignored-packages/${encodeURIComponent(name)}`, 'DELETE')
}

export function getServiceMonitorStatus() {
  return fetchJson<LocalServiceStatus>('/api/service/status')
}

export function startServiceMonitor() {
  return sendJson<LocalServiceStatus>('/api/service/start', 'POST')
}

export function stopServiceMonitor() {
  return sendJson<LocalServiceStatus>('/api/service/stop', 'POST')
}

export function refreshServiceMonitor() {
  return sendJson<LocalServiceStatus>('/api/service/refresh', 'POST')
}
