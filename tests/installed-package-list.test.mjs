import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('frontend api client exposes npm package list endpoint', async () => {
  const source = await readProjectFile('src/services/localApi.ts')

  assert.match(source, /export interface InstalledNpmPackage/)
  assert.match(source, /export interface InstalledPackageListResponse/)
  assert.match(source, /fetchJson<InstalledPackageListResponse>\('\/api\/npm\/packages'\)/)
})

test('InstalledPackageList renders package cards from props', async () => {
  const source = await readProjectFile('src/components/service/InstalledPackageList.vue')

  assert.match(source, /<script setup lang="ts">/)
  assert.match(source, /defineProps<\{\s*packages: InstalledNpmPackage\[\]/)
  assert.match(source, /v-for="group in groupedPackages"/)
  assert.match(source, /v-for="pkg in group\.packages"/)
  assert.match(source, /pkg\.name/)
  assert.match(source, /pkg\.version/)
  assert.match(source, /已安装服务\/包/)
})

test('installed packages page loads packages and renders InstalledPackageList', async () => {
  const source = await readProjectFile('src/views/InstalledPackagesPage.vue')

  assert.match(source, /import InstalledPackageList from '@\/components\/service\/InstalledPackageList\.vue'/)
  assert.match(source, /await getInstalledPackages\(\)/)
  assert.match(source, /<InstalledPackageList/)
  assert.doesNotMatch(source, /const visiblePackages = computed/)
  assert.match(source, /:packages="packages"/)
})
