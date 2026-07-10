import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import test from 'node:test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative) => readFileSync(resolve(root, relative), 'utf8')

const ci = read('.github/workflows/ci.yml')
const release = read('.github/workflows/release.yml')
const dependabot = read('.github/dependabot.yml')
const readme = read('README.md')

const requiredPlatforms = ['win-x64', 'linux-x64', 'macos-x64', 'macos-arm64']

test('ci.yml runs on push and pull_request', () => {
  assert.ok(ci.includes('pull_request'), 'CI workflow should run on pull_request')
  assert.ok(ci.includes('push:'), 'CI workflow should run on push')
})

test('ci.yml runs npm test, typecheck, build', () => {
  assert.ok(ci.includes('npm test'), 'CI workflow should run npm test')
  assert.ok(ci.includes('npm run typecheck'), 'CI workflow should run npm run typecheck')
  assert.ok(ci.includes('npm run build'), 'CI workflow should run npm run build')
})

test('ci.yml defines concurrency', () => {
  assert.ok(ci.includes('concurrency:'), 'CI workflow should define concurrency')
  assert.ok(ci.includes('cancel-in-progress:'), 'CI workflow should cancel in-progress runs')
})

test('ci.yml tests multiple Node versions', () => {
  assert.match(ci, /matrix:\s*\n\s*node-version:/, 'CI workflow should test multiple Node versions')
})

test('release.yml triggers on tag v* and manual dispatch', () => {
  assert.match(release, /v\*/, 'Release workflow should trigger on tag v*')
  assert.ok(release.includes('workflow_dispatch'), 'Release workflow should support manual dispatch')
})

test('release.yml matrix covers four platforms', () => {
  for (const label of requiredPlatforms) {
    assert.ok(release.includes(label), `Release workflow should reference ${label}`)
  }
  assert.ok(release.includes('windows-latest'), 'Release workflow should use windows-latest')
  assert.ok(release.includes('ubuntu-latest'), 'Release workflow should use ubuntu-latest')
  assert.ok(release.includes('macos-latest'), 'Release workflow should use macos-latest')
})

test('release.yml publishes a GitHub release with checksums', () => {
  assert.ok(release.includes('action-gh-release'), 'Release workflow should publish a release')
  assert.ok(release.includes('softprops/action-gh-release'), 'Release workflow should use softprops/action-gh-release')
  assert.ok(release.includes('sha256sum'), 'Release workflow should emit SHA-256 checksums')
  assert.ok(release.includes('fail_on_unmatched_files: true'), 'Release workflow should fail on missing files')
})

test('release.yml validates tag matches package.json version', () => {
  assert.ok(
    release.includes('Validate tag matches package.json'),
    'Release workflow should validate tag vs package.json version',
  )
})

test('README documents every platform artifact', () => {
  for (const label of requiredPlatforms) {
    assert.ok(readme.includes(`npm-service-manager-${label}`), `README should mention ${label}`)
  }
  assert.match(readme, /action-gh-release|GitHub Release/, 'README should mention GitHub Actions release flow')
})

test('dependabot configures npm and github-actions ecosystems', () => {
  assert.ok(dependabot.includes('package-ecosystem: npm'), 'Dependabot should monitor npm')
  assert.ok(dependabot.includes('package-ecosystem: github-actions'), 'Dependabot should monitor github-actions')
})