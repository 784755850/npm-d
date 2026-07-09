import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWindowsShellInvocation, resolveCommandName } from '../server/commandRunner.mjs'

test('command runner creates a controlled Windows shell invocation for npm', () => {
  assert.deepEqual(createWindowsShellInvocation('npm', ['--version'], 'C:\\Windows\\System32\\cmd.exe'), {
    command: 'C:\\Windows\\System32\\cmd.exe',
    args: ['/d', '/s', '/c', 'npm --version'],
  })
})

test('command runner keeps npm binary unchanged on non-Windows platforms', () => {
  assert.equal(resolveCommandName('npm', 'linux'), 'npm')
  assert.equal(resolveCommandName('npm', 'darwin'), 'npm')
})

test('command runner does not rewrite unrelated commands on Windows', () => {
  assert.equal(resolveCommandName('node', 'win32'), 'node')
})

test('command runner quotes Windows shell arguments with spaces', () => {
  assert.deepEqual(createWindowsShellInvocation('npm', ['prefix', 'path with spaces'], 'cmd.exe'), {
    command: 'cmd.exe',
    args: ['/d', '/s', '/c', 'npm prefix "path with spaces"'],
  })
})
