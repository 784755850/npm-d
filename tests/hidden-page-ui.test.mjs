import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('frontend api client exposes local settings endpoints', async () => {
  const source = await readProjectFile('src/services/localApi.ts')

  assert.match(source, /export interface LocalSettings/)
  assert.match(source, /export interface UpdateLocalSettingsPayload/)
  assert.match(source, /export interface IgnoredPackagePayload/)
  assert.match(source, /getLocalSettings\(\)/)
  assert.match(source, /fetchJson<LocalSettings>\('\/api\/settings'\)/)
  assert.match(source, /updateLocalSettings\(payload: UpdateLocalSettingsPayload\)/)
  assert.match(source, /sendJson<LocalSettings>\('\/api\/settings',\s*'PUT'/)
  assert.match(source, /addIgnoredPackage\(payload: IgnoredPackagePayload\)/)
  assert.match(source, /sendJson<LocalSettings>\('\/api\/settings\/ignored-packages',\s*'POST'/)
  assert.match(source, /removeIgnoredPackage\(name: string\)/)
  assert.match(source, /encodeURIComponent\(name\)/)
  assert.match(source, /sendJson<LocalSettings>\(`\/api\/settings\/ignored-packages\/\$\{encodeURIComponent\(name\)\}`,\s*'DELETE'/)
})

test('InstalledPackagesPage owns hidden packages inside the unified packages module', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /<script setup lang="ts">/)
  assert.match(source, /import \{ computed, onMounted, shallowRef \} from 'vue'/)
  assert.match(source, /getLocalSettings/)
  assert.match(source, /removeIgnoredPackage/)
  assert.match(source, /defineEmits<\{\s*back: \[\]/)
  assert.match(source, /const settings = shallowRef<LocalSettings \| null>\(null\)/)
  assert.match(source, /async function loadSettings\(\)/)
  assert.match(source, /settings\.value = await getLocalSettings\(\)/)
  assert.doesNotMatch(source, /async function addPackageToIgnoreList\(\)/)
  assert.match(source, /async function restoreIgnoredPackage\(name: string\)/)
  assert.match(source, /settings\.value = await removeIgnoredPackage\(name\)/)
  assert.match(source, /onMounted\(loadPageData\)/)
})

test('InstalledPackagesPage delegates hidden package restore controls to the package list module', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /aria-label="已安装服务\/包"/)
  assert.match(source, /@click="emit\('back'\)"/)
  assert.match(source, /:packages="packages"/)
  assert.match(source, /:ignored-package-names="ignoredPackageNames"/)
  assert.match(source, /@restore="restoreIgnoredPackage\(\$event\.name\)"/)
  assert.doesNotMatch(source, /v-model\.trim="newIgnoredPackage"/)
  assert.doesNotMatch(source, /@submit\.prevent="addPackageToIgnoreList"/)
  assert.doesNotMatch(source, /hidden-packages-card app-card/)
  assert.doesNotMatch(source, /v-for="hiddenPackage in hiddenPackageDetails"/)
})

test('App and quick launch no longer expose a separate hidden packages page', async () => {
  const appSource = await readProjectFile('src/App.vue')
  const quickLaunchSource = await readProjectFile('src/components/service/QuickLaunchPanel.vue')

  assert.doesNotMatch(appSource, /import HiddenPackagesPage from '@\/views\/HiddenPackagesPage\.vue'/)
  assert.match(appSource, /shallowRef<'dashboard' \| 'install' \| 'packages' \| 'settings'>\('dashboard'\)/)
  assert.doesNotMatch(appSource, /function openHiddenPackagesPage\(\)/)
  assert.doesNotMatch(appSource, /currentPage\.value = 'hidden'/)
  assert.doesNotMatch(appSource, /@open-hidden-packages=/)
  assert.doesNotMatch(appSource, /<HiddenPackagesPage/)
  assert.doesNotMatch(appSource, /currentPage === 'hidden'/)
  assert.match(appSource, /@open-packages=/)

  assert.doesNotMatch(quickLaunchSource, /openHiddenPackages: \[\]/)
  assert.doesNotMatch(quickLaunchSource, /@click="emit\('openHiddenPackages'\)"/)
  assert.doesNotMatch(quickLaunchSource, /已隐藏/)
})