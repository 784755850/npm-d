import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('SettingsPage owns npm registry and display preferences', async () => {
  const source = await readProjectFile('src/views/SettingsPage.vue')

  assert.match(source, /<script setup lang="ts">/)
  assert.match(source, /defineEmits<\{\s*back: \[\]/)
  assert.match(source, /getNpmRegistry/)
  assert.match(source, /updateNpmRegistry/)
  assert.match(source, /getLocalSettings/)
  assert.match(source, /updateLocalSettings/)
  assert.match(source, /const registryOptions = \[/)
  assert.match(source, /registry\.npmjs\.org/)
  assert.match(source, /registry\.npmmirror\.com/)
  assert.match(source, /mirrors\.cloud\.tencent\.com\/npm/)
  assert.match(source, /repo\.huaweicloud\.com\/repository\/npm/)
  assert.match(source, /v-model="selectedRegistry"/)
  assert.match(source, /v-model="customRegistry"/)
  assert.match(source, /v-model="hideIgnoredPackages"/)
  assert.match(source, /aria-label="应用设置"/)
  assert.match(source, /npm 镜像源/)
  assert.match(source, /展示偏好/)
})
