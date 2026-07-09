import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createDevProcessDefinitions } from '../scripts/devProcesses.mjs'

test('dev process definitions start api and vite through node executable', () => {
  const definitions = createDevProcessDefinitions('C:\\Program Files\\nodejs\\node.exe')

  assert.deepEqual(definitions, [
    {
      name: 'api',
      command: 'C:\\Program Files\\nodejs\\node.exe',
      args: ['scripts/start-local-api.mjs'],
    },
    {
      name: 'web',
      command: 'C:\\Program Files\\nodejs\\node.exe',
      args: ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1'],
    },
  ])
})
