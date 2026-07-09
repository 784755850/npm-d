import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative) => readFileSync(resolve(root, relative), 'utf8')

const github = read('.github/workflows/release.yml')
const gitee = read('.gitee/workflows/release.yml')
const readme = read('README.md')

const requiredPlatforms = ['win-x64', 'linux-x64', 'macos-x64', 'macos-arm64']

for (const label of requiredPlatforms) {
  assert.ok(github.includes(label), `GitHub workflow should reference ${label}`)
  assert.ok(readme.includes(`npm-service-manager-${label}`), `README should mention ${label} artifact`)
}

// Gitee runner doesn't provide Windows, so win-x64 lives only in GitHub.
assert.ok(github.includes('windows-latest'), 'GitHub workflow should use windows-latest')
assert.ok(github.includes('ubuntu-latest'), 'GitHub workflow should use ubuntu-latest')
assert.ok(github.includes('macos-latest'), 'GitHub workflow should use macos-latest')

for (const step of ['npm test', 'npm run typecheck', 'npm run build', 'npm run package']) {
  assert.ok(github.includes(step), `GitHub workflow should run ${step}`)
}

assert.ok(gitee.includes('npm run package'), 'Gitee workflow should run npm run package')
assert.ok(gitee.includes('ubuntu-latest') && gitee.includes('macos-latest'), 'Gitee workflow should include linux + macos runners')

assert.ok(/v\*/.test(github), 'GitHub workflow should trigger on tag pushes v*')
assert.ok(/v\*/.test(gitee), 'Gitee workflow should trigger on tag pushes v*')

assert.ok(/action-gh-release|softprops/.test(github), 'GitHub workflow should publish a release')

console.log('CI workflow assertions passed.')