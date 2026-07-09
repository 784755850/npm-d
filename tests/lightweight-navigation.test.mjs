import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('QuickLaunchPanel exposes icon actions for service start refresh install and packages modules', async () => {
  const source = await readProjectFile('src/components/service/QuickLaunchPanel.vue')

  assert.match(source, /<script setup lang="ts">/)
  assert.match(source, /defineEmits<\{/)
  assert.match(source, /start: \[\]/)
  assert.match(source, /refresh: \[\]/)
  assert.match(source, /openInstall: \[\]/)
  assert.match(source, /openPackages: \[\]/)
  assert.doesNotMatch(source, /openHiddenPackages: \[\]/)
  assert.match(source, /快捷启动/)
  assert.match(source, /安装服务/)
  assert.match(source, /已安装服务\/包/)
  assert.doesNotMatch(source, /已隐藏/)
})

test('App uses lightweight page state to switch between dashboard install packages and settings modules', async () => {
  const source = await readProjectFile('src/App.vue')

  assert.match(source, /shallowRef<'dashboard' \| 'install' \| 'packages' \| 'settings'>\('dashboard'\)/)
  assert.match(source, /import InstallServicePage from '@\/views\/InstallServicePage\.vue'/)
  assert.match(source, /import InstalledPackagesPage from '@\/views\/InstalledPackagesPage\.vue'/)
  assert.match(source, /import SettingsPage from '@\/views\/SettingsPage\.vue'/)
  assert.doesNotMatch(source, /import HiddenPackagesPage from '@\/views\/HiddenPackagesPage\.vue'/)
  assert.match(source, /@open-install="openInstallPage"/)
  assert.match(source, /@open-packages="openPackagesPage"/)
  assert.doesNotMatch(source, /@open-hidden-packages=/)
  assert.match(source, /aria-label="打开设置"/)
  assert.match(source, /v-if="currentPage === 'dashboard'"/)
  assert.match(source, /v-else-if="currentPage === 'install'"/)
  assert.match(source, /v-else-if="currentPage === 'packages'"/)
  assert.match(source, /v-else-if="currentPage === 'settings'"/)
  assert.doesNotMatch(source, /currentPage === 'hidden'/)
  assert.match(source, /@back="openDashboard"/)
})

test('dashboard renders quick launch panel instead of installed package list', async () => {
  const source = await readProjectFile('src/views/NpmServiceDashboard.vue')

  assert.match(source, /import QuickLaunchPanel from '@\/components\/service\/QuickLaunchPanel\.vue'/)
  assert.match(source, /defineEmits<\{/)
  assert.match(source, /openInstall: \[\]/)
  assert.match(source, /openPackages: \[\]/)
  assert.doesNotMatch(source, /openHiddenPackages: \[\]/)
  assert.match(source, /<QuickLaunchPanel/)
  assert.match(source, /@open-install="emit\('openInstall'\)"/)
  assert.match(source, /@open-packages="emit\('openPackages'\)"/)
  assert.doesNotMatch(source, /@open-hidden-packages=/)
  assert.doesNotMatch(source, /<InstalledPackageList/)
})

test('installed packages page loads package list independently and supports back navigation', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /import InstalledPackageList from '@\/components\/service\/InstalledPackageList\.vue'/)
  assert.match(source, /defineEmits<\{\s*back: \[\]/)
  assert.match(source, /onMounted\(loadPageData\)/)
  assert.match(source, /await getInstalledPackages\(\)/)
  assert.match(source, /@click="emit\('back'\)"/)
  assert.match(source, /<InstalledPackageList/)
  assert.doesNotMatch(source, /NpmInstallPanel/)
})
