import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function readProjectFile(relativePath) {
  return readFile(resolve(root, relativePath), 'utf8')
}

test('README documents every script defined in package.json', async () => {
  const packageJson = JSON.parse(await readProjectFile('package.json'))
  const readme = await readProjectFile('README.md')

  const documented = new Set()
  const pattern = /npm run ([a-z0-9:-]+)/gi
  let match

  while ((match = pattern.exec(readme)) !== null) {
    documented.add(match[1])
  }

  for (const script of Object.keys(packageJson.scripts)) {
    assert.ok(
      documented.has(script),
      `README should mention \`npm run ${script}\``,
    )
  }
})

test('README links to the production packaging and verification flow', async () => {
  const readme = await readProjectFile('README.md')

  assert.match(readme, /npm run package/)
  assert.match(readme, /npm-service-manager-win-x64\.zip/)
  assert.match(readme, /npm-service-manager-linux-x64\.zip/)
  assert.match(readme, /npm-service-manager-macos-x64\.zip/)
  assert.match(readme, /npm-service-manager-macos-arm64\.zip/)
  assert.match(readme, /npm run start/)
  assert.match(readme, /release\/manifest\.json/)
})

test('build-artifact script packs dist, server and root config files for each platform', async () => {
  const source = await readProjectFile('scripts/build-artifact.mjs')

  assert.match(source, /PLATFORMS/)
  assert.match(source, /win-x64/)
  assert.match(source, /linux-x64/)
  assert.match(source, /macos-x64/)
  assert.match(source, /macos-arm64/)
  assert.match(source, /SOURCE_ENTRIES/)
  assert.match(source, /dist/)
  assert.match(source, /server/)
  assert.match(source, /package\.json/)
  assert.match(source, /scripts/)
  assert.match(source, /PLATFORM\.txt/)
  assert.match(source, /start\.cmd/)
  assert.match(source, /start\.sh/)
  assert.match(source, /archiveNameFor/)
  assert.match(source, /buildPlatform/)
})

test('start-production script exposes both api and preview ports', async () => {
  const source = await readProjectFile('scripts/start-production.mjs')

  assert.match(source, /scripts\/start-local-api\.mjs/)
  assert.match(source, /vite\.js/)
  assert.match(source, /preview/)
  assert.match(source, /4174/)
  assert.match(source, /4173/)
})