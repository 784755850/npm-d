import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { test } from 'node:test'
import { createPackageManager } from '../server/packageManager.mjs'
import { createInvocation } from '../server/commandRunner.mjs'

function createChildProcess(pid = 9876) {
  const child = new EventEmitter()
  child.pid = pid
  child.killCalls = []
  child.kill = (signal) => {
    child.killCalls.push(signal)
    child.emit('exit', 0, signal)
    return true
  }
  child.unref = () => {}
  return child
}

const detector = {
  listPackages: async () => ({
    available: true,
    packages: [
      {
        name: 'vite',
        version: '7.3.6',
        scope: 'global',
        installPath: '/usr/local/lib/node_modules/vite',
        status: 'installed',
        bin: [{ name: 'vite', path: 'bin/vite.js' }],
      },
      {
        name: 'left-pad',
        version: '1.3.0',
        scope: 'global',
        installPath: '/usr/local/lib/node_modules/left-pad',
        status: 'installed',
        bin: [],
      },
    ],
    checkedAt: '2026-07-09T00:00:00.000Z',
  }),
}

test('package manager starts only a declared bin command from an installed package', async () => {
  const spawnCalls = []
  const child = createChildProcess(2468)
  const manager = createPackageManager({
    detector,
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    spawnProcess: (command, args, options) => {
      spawnCalls.push({ command, args, options })
      return child
    },
  })

  const result = await manager.startPackage({ name: 'vite', command: 'vite', args: ['--host', '127.0.0.1'] })

  assert.equal(result.status, 'running')
  assert.equal(result.name, 'vite')
  assert.equal(result.command, 'vite')
  assert.equal(result.pid, 2468)
  const expected = createInvocation('npm', ['exec', '-g', '--', 'vite', '--host', '127.0.0.1'])

  assert.deepEqual(spawnCalls, [
    {
      command: expected.command,
      args: expected.args,
      options: { windowsHide: true, stdio: 'ignore' },
    },
  ])
})

test('package manager rewrites npm exec invocation through Windows shell when on win32', () => {
  const invocation = createInvocation('npm', ['exec', '-g', '--', '9router'], 'win32')

  assert.match(invocation.command, /cmd\.exe$/i)
  assert.deepEqual(invocation.args, ['/d', '/s', '/c', 'npm exec -g -- 9router'])
})

test('package manager rejects packages without a bin command', async () => {
  const manager = createPackageManager({ detector })

  await assert.rejects(
    () => manager.startPackage({ name: 'left-pad' }),
    /does not expose a runnable bin command/,
  )
})

test('package manager stops only a process started by this app', async () => {
  const child = createChildProcess(1357)
  const manager = createPackageManager({
    detector,
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    spawnProcess: () => child,
  })

  await manager.startPackage({ name: 'vite', command: 'vite' })
  const result = await manager.stopPackage({ name: 'vite' })

  assert.equal(result.status, 'stopped')
  assert.equal(result.name, 'vite')
  assert.deepEqual(child.killCalls, ['SIGTERM'])

  await assert.rejects(
    () => manager.stopPackage({ name: 'vite' }),
    /No running process tracked for package/,
  )
})

test('package manager uninstalls only when confirmName matches package name', async () => {
  const calls = []
  const manager = createPackageManager({
    detector,
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    runCommand: async (command, args) => {
      calls.push([command, args])
      return { stdout: 'removed 1 package\n', stderr: '', exitCode: 0 }
    },
  })

  await assert.rejects(
    () => manager.uninstallPackage({ name: 'vite', confirmName: 'wrong-name' }),
    /Package name confirmation does not match/,
  )

  const result = await manager.uninstallPackage({ name: 'vite', confirmName: 'vite' })

  assert.equal(result.status, 'uninstalled')
  assert.equal(result.name, 'vite')
  assert.deepEqual(calls, [['npm', ['uninstall', '-g', 'vite']]])
})

test('package manager reads and updates npm registry', async () => {
  const calls = []
  const manager = createPackageManager({
    runCommand: async (command, args) => {
      calls.push([command, args])

      if (args.join(' ') === 'config get registry') {
        return { stdout: 'https://registry.npmjs.org\n', stderr: '', exitCode: 0 }
      }

      return { stdout: '', stderr: '', exitCode: 0 }
    },
  })

  const current = await manager.getRegistry()
  const updated = await manager.setRegistry({ registry: 'https://registry.npmmirror.com/' })

  assert.deepEqual(current, { registry: 'https://registry.npmjs.org/' })
  assert.deepEqual(updated, { registry: 'https://registry.npmmirror.com/' })
  assert.deepEqual(calls, [
    ['npm', ['config', 'get', 'registry']],
    ['npm', ['config', 'set', 'registry', 'https://registry.npmmirror.com/']],
  ])
})

test('package manager searches npm packages with selected registry', async () => {
  const calls = []
  const manager = createPackageManager({
    runCommand: async (command, args) => {
      calls.push([command, args])
      return {
        stdout: JSON.stringify([
          {
            name: 'vite',
            version: '7.3.6',
            description: 'Native-ESM powered web dev build tool',
            date: '2026-07-09T00:00:00.000Z',
            links: { npm: 'https://www.npmjs.com/package/vite' },
          },
        ]),
        stderr: '',
        exitCode: 0,
      }
    },
  })

  const result = await manager.searchPackages({
    query: 'vite',
    registry: 'https://registry.npmmirror.com/',
  })

  assert.deepEqual(calls, [
    ['npm', ['search', 'vite', '--json', '--registry', 'https://registry.npmmirror.com/']],
  ])
  assert.deepEqual(result, {
    query: 'vite',
    registry: 'https://registry.npmmirror.com/',
    packages: [
      {
        name: 'vite',
        version: '7.3.6',
        description: 'Native-ESM powered web dev build tool',
        date: '2026-07-09T00:00:00.000Z',
        npmUrl: 'https://www.npmjs.com/package/vite',
      },
    ],
  })
})

test('package manager installs a global npm package with selected registry', async () => {
  const calls = []
  const manager = createPackageManager({
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    runCommand: async (command, args) => {
      calls.push([command, args])
      return { stdout: 'added 1 package\n', stderr: '', exitCode: 0 }
    },
  })

  const result = await manager.installPackage({
    name: '@vue/cli',
    registry: 'https://registry.npmjs.org/',
  })

  assert.deepEqual(calls, [
    ['npm', ['install', '-g', '@vue/cli', '--registry', 'https://registry.npmjs.org/']],
  ])
  assert.deepEqual(result, {
    status: 'installed',
    name: '@vue/cli',
    registry: 'https://registry.npmjs.org/',
    installedAt: '2026-07-09T00:00:00.000Z',
  })
})

test('package manager rejects invalid registry urls and empty search queries', async () => {
  const manager = createPackageManager()

  await assert.rejects(
    () => manager.setRegistry({ registry: 'file:///tmp/npm' }),
    /Invalid npm registry URL/,
  )
  await assert.rejects(
    () => manager.searchPackages({ query: '   ' }),
    /Search query is required/,
  )
})
