import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('NpmInstallPanel exposes focused package search and install controls', async () => {
  const source = await readProjectFile('src/components/service/NpmInstallPanel.vue')

  assert.match(source, /defineEmits<\{/)
  assert.match(source, /installed: \[result: NpmPackageInstallResult\]/)
  assert.match(source, /getNpmRegistry/)
  assert.match(source, /searchNpmPackages/)
  assert.match(source, /installNpmPackage/)
  assert.doesNotMatch(source, /updateNpmRegistry/)
  assert.doesNotMatch(source, /v-model="selectedRegistry"/)
  assert.doesNotMatch(source, /v-model="customRegistry"/)
  assert.match(source, /v-model="searchKeyword"/)
  assert.match(source, /placeholder="搜索 npm 包名"/)
  assert.match(source, /@click="searchPackages"/)
  assert.match(source, /@click="installPackage\(pkg\)"/)
  assert.match(source, /安装/)
})

test('NpmInstallPanel paginates package search results', async () => {
  const source = await readProjectFile('src/components/service/NpmInstallPanel.vue')

  assert.match(source, /const pageSize = 8/)
  assert.match(source, /const currentPage = shallowRef\(1\)/)
  assert.match(source, /const totalPages = computed\(\(\) => Math\.max\(1, Math\.ceil\(searchResults\.value\.length \/ pageSize\)\)\)/)
  assert.match(source, /const paginatedSearchResults = computed/)
  assert.match(source, /searchResults\.value\.slice\(startIndex, startIndex \+ pageSize\)/)
  assert.match(source, /currentPage\.value = 1/)
  assert.match(source, /v-for="pkg in paginatedSearchResults"/)
  assert.match(source, /class="pagination"/)
  assert.match(source, /aria-label="搜索结果分页"/)
  assert.match(source, /第 \{\{ currentPage \}\} \/ \{\{ totalPages \}\} 页/)
})

test('InstallServicePage renders install panel and offers a packages follow-up', async () => {
  const source = await readProjectFile('src/views/InstallServicePage.vue')

  assert.match(source, /import NpmInstallPanel from '@\/components\/service\/NpmInstallPanel\.vue'/)
  assert.match(source, /defineEmits<\{\s*back: \[\]\s*openPackages: \[\]/)
  assert.match(source, /aria-label="安装 npm 服务"/)
  assert.match(source, /<NpmInstallPanel/)
  assert.match(source, /@installed="handlePackageInstalled"/)
  assert.match(source, /@click="emit\('openPackages'\)"/)
})

test('InstalledPackagesPage no longer renders install panel after module split', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.doesNotMatch(source, /import NpmInstallPanel/)
  assert.doesNotMatch(source, /handlePackageInstalled/)
  assert.doesNotMatch(source, /<NpmInstallPanel/)
  assert.match(source, /<InstalledPackageList/)
})
