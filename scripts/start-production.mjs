// Starts the packaged app: local Node API on 4174 and the built Vite
// preview server on 4173. Used by `npm run start` after `npm run package`
// extracts the release archive.

import { spawn } from 'node:child_process'
import process from 'node:process'

const apiPort = 4174
const previewPort = 4173
const children = []

function start(name, command, args, env = process.env) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    env,
  })

  child.on('exit', (code, signal) => {
    if (signal) return
    if (code && code !== 0) {
      console.error(`${name} exited with code ${code}`)
      shutdown(code)
    }
  })

  children.push(child)
  return child
}

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) {
      child.kill()
    }
  }
  process.exit(code)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

start('api', process.execPath, ['scripts/start-local-api.mjs'])
start('preview', process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(previewPort)])

console.log(`npm-service-manager production stack started`)
console.log(`- api:      http://127.0.0.1:${apiPort}`)
console.log(`- preview:  http://127.0.0.1:${previewPort}`)