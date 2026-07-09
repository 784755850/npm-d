import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createNpmDetector } from '../server/npmDetector.mjs'

test('npm detector reads node/npm versions, global paths and package count', async () => {
  const calls = []
  const detector = createNpmDetector({
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    runCommand: async (command, args) => {
      calls.push([command, ...args].join(' '))

      if (command === 'node') {
        return { stdout: 'v20.11.1\n', stderr: '', exitCode: 0 }
      }

      if (command === 'npm' && args.join(' ') === '--version') {
        return { stdout: '10.2.4\n', stderr: '', exitCode: 0 }
      }

      if (command === 'npm' && args.join(' ') === 'root -g') {
        return { stdout: 'C:\\Users\\dev\\AppData\\Roaming\\npm\\node_modules\n', stderr: '', exitCode: 0 }
      }

      if (command === 'npm' && args.join(' ') === 'prefix -g') {
        return { stdout: 'C:\\Users\\dev\\AppData\\Roaming\\npm\n', stderr: '', exitCode: 0 }
      }

      if (command === 'npm' && args.join(' ') === 'list -g --depth=0 --json') {
        return {
          stdout: JSON.stringify({
            dependencies: {
              vite: { version: '7.3.6' },
              typescript: { version: '5.9.3' },
            },
          }),
          stderr: '',
          exitCode: 0,
        }
      }

      throw new Error(`Unexpected command: ${command} ${args.join(' ')}`)
    },
  })

  const status = await detector.detect()

  assert.deepEqual(calls, [
    'node --version',
    'npm --version',
    'npm root -g',
    'npm prefix -g',
    'npm list -g --depth=0 --json',
  ])
  assert.equal(status.available, true)
  assert.equal(status.nodeVersion, 'v20.11.1')
  assert.equal(status.npmVersion, '10.2.4')
  assert.equal(status.globalRoot, 'C:\\Users\\dev\\AppData\\Roaming\\npm\\node_modules')
  assert.equal(status.globalPrefix, 'C:\\Users\\dev\\AppData\\Roaming\\npm')
  assert.equal(status.packageCount, 2)
  assert.equal(status.checkedAt, '2026-07-09T00:00:00.000Z')
})

test('npm detector lists globally installed npm packages with versions', async () => {
  const detector = createNpmDetector({
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    runCommand: async (command, args) => {
      if (command === 'npm' && args.join(' ') === 'root -g') {
        return { stdout: 'D:\\DevTools\\Node\\npm_global\\node_modules\n', stderr: '', exitCode: 0 }
      }

      if (command === 'npm' && args.join(' ') === 'list -g --depth=0 --json') {
        return {
          stdout: JSON.stringify({
            dependencies: {
              '@vue/cli': {
                version: '5.0.8',
                bin: {
                  vue: 'bin/vue.js',
                },
              },
              vite: {
                version: '7.3.6',
                bin: {
                  vite: 'bin/openChrome.applescript',
                },
              },
            },
          }),
          stderr: '',
          exitCode: 0,
        }
      }

      throw new Error(`Unexpected command: ${command} ${args.join(' ')}`)
    },
  })

  const result = await detector.listPackages()

  assert.equal(result.available, true)
  assert.equal(result.globalRoot, 'D:\\DevTools\\Node\\npm_global\\node_modules')
  assert.deepEqual(result.packages, [
    {
      name: '@vue/cli',
      version: '5.0.8',
      scope: 'global',
      installPath: 'D:\\DevTools\\Node\\npm_global\\node_modules\\@vue\\cli',
      status: 'installed',
      bin: [
        {
          name: 'vue',
          path: 'bin/vue.js',
        },
      ],
    },
    {
      name: 'vite',
      version: '7.3.6',
      scope: 'global',
      installPath: 'D:\\DevTools\\Node\\npm_global\\node_modules\\vite',
      status: 'installed',
      bin: [
        {
          name: 'vite',
          path: 'bin/openChrome.applescript',
        },
      ],
    },
  ])
  assert.equal(result.checkedAt, '2026-07-09T00:00:00.000Z')
})

test('npm detector reads package.json bin metadata when npm list omits bin fields', async () => {
  const detector = createNpmDetector({
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    readPackageJson: async (packageJsonPath) => {
      assert.equal(packageJsonPath, 'D:\\DevTools\\Node\\npm_global\\node_modules\\vite\\package.json')
      return JSON.stringify({
        bin: {
          vite: 'bin/vite.js',
        },
      })
    },
    runCommand: async (command, args) => {
      if (command === 'npm' && args.join(' ') === 'root -g') {
        return { stdout: 'D:\\DevTools\\Node\\npm_global\\node_modules\n', stderr: '', exitCode: 0 }
      }

      if (command === 'npm' && args.join(' ') === 'list -g --depth=0 --json') {
        return {
          stdout: JSON.stringify({
            dependencies: {
              vite: { version: '7.3.6' },
            },
          }),
          stderr: '',
          exitCode: 0,
        }
      }

      throw new Error(`Unexpected command: ${command} ${args.join(' ')}`)
    },
  })

  const result = await detector.listPackages()

  assert.deepEqual(result.packages[0].bin, [
    {
      name: 'vite',
      path: 'bin/vite.js',
    },
  ])
})

test('npm detector returns unavailable status when npm command fails', async () => {
  const detector = createNpmDetector({
    now: () => new Date('2026-07-09T00:00:00.000Z'),
    runCommand: async (command) => {
      if (command === 'node') {
        return { stdout: 'v20.11.1\n', stderr: '', exitCode: 0 }
      }

      throw new Error('npm is not installed')
    },
  })

  const status = await detector.detect()

  assert.equal(status.available, false)
  assert.equal(status.nodeVersion, 'v20.11.1')
  assert.equal(status.npmVersion, null)
  assert.match(status.error, /npm is not installed/)
})
