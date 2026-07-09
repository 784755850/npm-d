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
  return fetchJson<NpmRegistryResponse>('/api/npm/registry', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function searchNpmPackages(query: string, registry: string) {
  const params = new URLSearchParams({ q: query, registry })

  return fetchJson<NpmPackageSearchResponse>(`/api/npm/packages/search?${params.toString()}`)
}

export function installNpmPackage(payload: InstallNpmPackagePayload) {
  return fetchJson<NpmPackageInstallResult>('/api/npm/packages/install', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function startInstalledPackage(payload: StartInstalledPackagePayload) {
  return fetchJson<PackageProcessResult>('/api/npm/packages/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function stopInstalledPackage(payload: PackageNamePayload) {
  return fetchJson<PackageProcessResult>('/api/npm/packages/stop', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function uninstallInstalledPackage(payload: UninstallInstalledPackagePayload) {
  return fetchJson<PackageProcessResult>('/api/npm/packages/uninstall', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function getLocalSettings() {
  return fetchJson<LocalSettings>('/api/settings')
}

export function updateLocalSettings(payload: UpdateLocalSettingsPayload) {
  return fetchJson<LocalSettings>('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function addIgnoredPackage(payload: IgnoredPackagePayload) {
  return fetchJson<LocalSettings>('/api/settings/ignored-packages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function removeIgnoredPackage(name: string) {
  return fetchJson<LocalSettings>(`/api/settings/ignored-packages/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  })
}

export function getServiceMonitorStatus() {
  return fetchJson<LocalServiceStatus>('/api/service/status')
}

export function startServiceMonitor() {
  return fetchJson<LocalServiceStatus>('/api/service/start', { method: 'POST' })
}

export function stopServiceMonitor() {
  return fetchJson<LocalServiceStatus>('/api/service/stop', { method: 'POST' })
}

export function refreshServiceMonitor() {
  return fetchJson<LocalServiceStatus>('/api/service/refresh', { method: 'POST' })
}
