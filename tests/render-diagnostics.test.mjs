import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('App shell logs key render lifecycle checkpoints in development', async () => {
  const source = await readProjectFile('src/App.vue')

  assert.match(source, /import \{ onMounted, onUpdated, shallowRef, watch \} from 'vue'/)
  assert.match(source, /function logAppRenderCheckpoint/)
  assert.match(source, /import\.meta\.env\.DEV/)
  assert.match(source, /console\.debug\('\[render\]\[app-shell\]/)
  assert.match(source, /onMounted\(\(\) => \{/)
  assert.match(source, /logAppRenderCheckpoint\('mounted'/)
  assert.match(source, /onUpdated\(\(\) => \{/)
  assert.match(source, /logAppRenderCheckpoint\('updated'/)
  assert.match(source, /watch\(currentPage,\s*\(nextPage, previousPage\)/)
  assert.match(source, /logAppRenderCheckpoint\('page-change'/)
})

test('Dashboard logs data loading and user action checkpoints in development', async () => {
  const source = await readProjectFile('src/views/NpmServiceDashboard.vue')

  assert.match(source, /import \{ computed, onMounted, onUpdated, shallowRef \} from 'vue'/)
  assert.match(source, /function logDashboardRenderCheckpoint/)
  assert.match(source, /import\.meta\.env\.DEV/)
  assert.match(source, /console\.debug\('\[render\]\[dashboard\]/)
  assert.match(source, /logDashboardRenderCheckpoint\('mounted'/)
  assert.match(source, /logDashboardRenderCheckpoint\('updated'/)
  assert.match(source, /logDashboardRenderCheckpoint\('load-initial-start'/)
  assert.match(source, /logDashboardRenderCheckpoint\('load-initial-success'/)
  assert.match(source, /logDashboardRenderCheckpoint\('load-initial-error'/)
  assert.match(source, /logDashboardRenderCheckpoint\('action-start-service'/)
  assert.match(source, /logDashboardRenderCheckpoint\('action-refresh-service'/)
})
