import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('global app styles expose shared page and card layout primitives', async () => {
  const source = await readProjectFile('src/styles/app.css')

  assert.match(source, /--page-width:\s*430px/)
  assert.match(source, /\.app-shell\s*\{/)
  assert.match(source, /\.app-topbar\s*\{/)
  assert.match(source, /\.app-hero-card\s*\{/)
  assert.match(source, /\.app-page\s*\{/)
  assert.match(source, /\.app-page-head\s*\{/)
  assert.match(source, /\.app-card\s*\{/)
  assert.match(source, /\.app-section-head\s*\{/)
  assert.match(source, /\.app-pill\s*\{/)
  assert.match(source, /\.app-button\s*\{/)
  assert.match(source, /\.app-icon-button\s*\{/)
  assert.match(source, /\.action-grid\s*\{/)
})

test('root app shell and dashboard hero use shared main page layout primitives', async () => {
  const app = await readProjectFile('src/App.vue')

  assert.match(app, /class="shell app-shell"/)
  assert.match(app, /class="topbar app-topbar"/)
  assert.match(app, /class="settings app-icon-button"/)
  assert.match(app, /class="status-card app-hero-card"/)
  assert.match(app, /class="status-row app-hero-row"/)
  assert.match(app, /class="mini-action app-button light"/)
})

test('unified packages page uses shared page headers', async () => {
  const packagesPage = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(packagesPage, /class="packages-page app-page"/)
  assert.match(packagesPage, /class="page-head app-page-head"/)
  assert.match(packagesPage, /class="back-button app-button ghost"/)
  assert.match(packagesPage, /class="refresh-button app-button primary"/)
  assert.doesNotMatch(packagesPage, /hidden-packages-card/)
})

test('settings-related package module uses shared card with compact icon app layout', async () => {
  const list = await readProjectFile('src/components/service/InstalledPackageList.vue')
  const card = await readProjectFile('src/components/service/PackageCard.vue')

  assert.match(list, /class="package-section app-card"/)
  assert.match(list, /class="section-head app-section-head"/)
  assert.match(list, /class="count-pill app-pill"/)
  assert.match(list, /class="package-icon-grid"/)
  assert.match(card, /class="package-icon-card"/)
  assert.match(card, /class="package-quick-actions"/)
  assert.match(card, /class="quick-action danger"/)
})

test('quick launch keeps the same card and header alignment as settings-related pages', async () => {
  const source = await readProjectFile('src/components/service/QuickLaunchPanel.vue')

  assert.match(source, /class="quick-panel app-card"/)
  assert.match(source, /class="section-head app-section-head"/)
  assert.match(source, /class="tag app-pill"/)
})

test('dashboard service and monitor modules share the same card/header structure', async () => {
  const dashboard = await readProjectFile('src/views/NpmServiceDashboard.vue')
  const serviceConsole = await readProjectFile('src/components/service/ServiceConsole.vue')
  const realtimeMonitor = await readProjectFile('src/components/service/RealtimeMonitor.vue')

  assert.match(dashboard, /class="dashboard app-page"/)
  assert.match(dashboard, /class="event-section app-card"/)
  assert.match(dashboard, /class="section-head app-section-head"/)
  assert.match(dashboard, /class="tag app-pill"/)

  assert.match(serviceConsole, /class="service-section app-card"/)
  assert.match(serviceConsole, /class="section-head app-section-head"/)
  assert.match(serviceConsole, /class="tag app-pill"/)

  assert.match(realtimeMonitor, /class="monitor-section app-card"/)
  assert.match(realtimeMonitor, /class="section-head app-section-head"/)
  assert.match(realtimeMonitor, /class="tag app-pill"/)
})

test('dashboard places quick launch before realtime monitor', async () => {
  const dashboard = await readProjectFile('src/views/NpmServiceDashboard.vue')

  assert.ok(
    dashboard.indexOf('<QuickLaunchPanel') < dashboard.indexOf('<RealtimeMonitor'),
    'QuickLaunchPanel should render before RealtimeMonitor in the dashboard template',
  )
})
