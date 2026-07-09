import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('service console is split into a typed Vue component with control events', async () => {
  const source = await readProjectFile('src/components/service/ServiceConsole.vue')

  assert.match(source, /<script setup lang="ts">/)
  assert.match(source, /defineProps<\{\s*service: ServiceRuntimeState/)
  assert.match(source, /defineEmits<\{\s*start: \[\]/)
  assert.match(source, /restart: \[\]/)
  assert.match(source, /refresh: \[\]/)
  assert.match(source, /停止监控服务|启动监控服务/)
})

test('realtime monitor is split into a typed Vue component for metric cards', async () => {
  const source = await readProjectFile('src/components/service/RealtimeMonitor.vue')

  assert.match(source, /<script setup lang="ts">/)
  assert.match(source, /defineProps<\{\s*metrics: MonitorMetric\[\]/)
  assert.match(source, /v-for="metric in metrics"/)
  assert.match(source, /:style="\{ width: `\$\{metric\.percent\}%` \}"/)
  assert.match(source, /实时监控/)
})

test('dashboard view composes the split service components', async () => {
  const source = await readProjectFile('src/views/NpmServiceDashboard.vue')

  assert.match(source, /import ServiceConsole from '@\/components\/service\/ServiceConsole\.vue'/)
  assert.match(source, /import RealtimeMonitor from '@\/components\/service\/RealtimeMonitor\.vue'/)
  assert.match(source, /<ServiceConsole/)
  assert.match(source, /<RealtimeMonitor/)
})

test('shared service component types are available from one module', async () => {
  const source = await readProjectFile('src/components/service/types.ts')

  assert.match(source, /export interface ServiceRuntimeState/)
  assert.match(source, /export interface MonitorMetric/)
  assert.match(source, /status: 'running' \| 'stopped' \| 'starting' \| 'error'/)
})
