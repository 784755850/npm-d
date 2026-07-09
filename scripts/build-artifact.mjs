// Packs the production frontend bundle together with the local Node API
// into per-platform distributable zips under release/. Each platform gets
// its own staging directory, platform-specific launch scripts, and a
// release manifest entry describing how to run it.

import { spawn } from 'node:child_process'
import { chmodSync, cpSync, existsSync } from 'node:fs'
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const releaseDir = join(root, 'release')

// Each platform entry declares:
//   - id: short identifier used for staging dir + zip name
//   - os:  NPM `os` value (linux/darwin/win32)
//   - cpu: NPM `cpu` value (x64/arm64)
//   - label: human readable label used in PLATFORM.txt and manifest
//   - launcher: filename dropped into staging root (start.cmd or start.sh)
//   - launcherBody: content of that launcher
//   - platformNotes: short paragraph printed in PLATFORM.txt
const PLATFORMS = [
  {
    id: 'win-x64',
    os: 'win32',
    cpu: 'x64',
    label: 'Windows (x64)',
    launcher: 'start.cmd',
    launcherBody:
      '@ECHO OFF\r\n' +
      'REM Start the packaged npm-service-manager on Windows.\r\n' +
      'IF NOT EXIST node_modules (\r\n' +
      '  echo Installing production dependencies...\r\n' +
      '  CALL npm.cmd install --omit=dev\r\n' +
      ')\r\n' +
      'CALL npm.cmd run start\r\n',
    platformNotes:
      'Windows x64 build. Launch with `start.cmd`. Requires Node.js 18+ on PATH.',
  },
  {
    id: 'linux-x64',
    os: 'linux',
    cpu: 'x64',
    label: 'Linux (x64)',
    launcher: 'start.sh',
    launcherBody:
      '#!/usr/bin/env bash\n' +
      'set -euo pipefail\n' +
      'cd "$(dirname "$0")"\n' +
      'if [ ! -d node_modules ]; then\n' +
      '  echo "Installing production dependencies..."\n' +
      '  npm install --omit=dev\n' +
      'fi\n' +
      'exec npm run start\n',
    platformNotes:
      'Linux x64 build. Launch with `./start.sh`. Requires Node.js 18+ on PATH.',
  },
  {
    id: 'macos-x64',
    os: 'darwin',
    cpu: 'x64',
    label: 'macOS (Intel)',
    launcher: 'start.sh',
    launcherBody:
      '#!/usr/bin/env bash\n' +
      'set -euo pipefail\n' +
      'cd "$(dirname "$0")"\n' +
      'if [ ! -d node_modules ]; then\n' +
      '  echo "Installing production dependencies..."\n' +
      '  npm install --omit=dev\n' +
      'fi\n' +
      'exec npm run start\n',
    platformNotes:
      'macOS Intel build. Launch with `./start.sh`. Requires Node.js 18+ on PATH.',
  },
  {
    id: 'macos-arm64',
    os: 'darwin',
    cpu: 'arm64',
    label: 'macOS (Apple Silicon)',
    launcher: 'start.sh',
    launcherBody:
      '#!/usr/bin/env bash\n' +
      'set -euo pipefail\n' +
      'cd "$(dirname "$0")"\n' +
      'if [ ! -d node_modules ]; then\n' +
      '  echo "Installing production dependencies..."\n' +
      '  npm install --omit=dev\n' +
      'fi\n' +
      'exec npm run start\n',
    platformNotes:
      'macOS Apple Silicon build. Launch with `./start.sh`. Requires Node.js 18+ on PATH.',
  },
]

const SOURCE_ENTRIES = [
  'dist',
  'server',
  'scripts',
  'package.json',
  'package-lock.json',
  'README.md',
  '.gitignore',
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
]

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, ...options })
    let stderr = ''

    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString()
    })

    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) {
        resolve()
        return
      }
      reject(new Error(`${command} ${args.join(' ')} exited with code ${code}: ${stderr}`))
    })
  })
}

async function ensureCleanDir(path) {
  await rm(path, { recursive: true, force: true })
  await mkdir(path, { recursive: true })
}

async function copyEntry(sourceEntries, entry, stagingDir) {
  const source = join(root, entry)
  const target = join(stagingDir, entry)

  if (!existsSync(source)) {
    return
  }

  await mkdir(dirname(target), { recursive: true })
  cpSync(source, target, { recursive: true, force: true })
}

async function loadManifest() {
  const file = join(root, 'package.json')
  const raw = await import('node:fs/promises').then(({ readFile }) => readFile(file, 'utf8'))
  return JSON.parse(raw)
}

async function writePackagedManifest(manifest, platform, stagingDir) {
  const manifestPath = join(stagingDir, 'package.json')
  const packaged = {
    name: manifest.name,
    version: manifest.version,
    private: true,
    type: manifest.type,
    description: manifest.description,
    scripts: {
      start: manifest.scripts.start,
      api: manifest.scripts.api,
      preview: manifest.scripts.preview,
    },
    dependencies: manifest.dependencies,
    engines: manifest.engines,
    os: [platform.os],
    cpu: [platform.cpu],
  }

  await writeFile(manifestPath, JSON.stringify(packaged, null, 2) + '\n', 'utf8')
}

async function writePlatformNotes(platform, stagingDir) {
  const path = join(stagingDir, 'PLATFORM.txt')
  const body =
    `npm-service-manager ${platform.label}\n` +
    `\n` +
    `${platform.platformNotes}\n` +
    `\n` +
    `Archive contents:\n` +
    `- dist/         : built Vite frontend (static assets)\n` +
    `- server/       : local Node API (ESM, no third-party deps)\n` +
    `- scripts/      : launch helpers and start-production.mjs\n` +
    `- package.json  : minimal manifest with ` +
    `${platform.os}/${platform.cpu} filters\n` +
    `- ${platform.launcher.padEnd(12)} : one-shot launcher for this platform\n` +
    `\n` +
    `Steps:\n` +
    `  1. Extract this archive to any folder.\n` +
    `  2. Make sure Node.js 18+ is on PATH.\n` +
    `  3. Run the launcher: ` +
    (platform.launcher.endsWith('.cmd') ? `\\${platform.launcher}\n` : `./${platform.launcher}\n`) +
    `\n` +
    `The launcher will run \`npm install --omit=dev\` on first use, then start the\n` +
    `local API on http://127.0.0.1:4174 and the preview server on http://127.0.0.1:4173.\n`

  await writeFile(path, body, 'utf8')
}

async function writeLauncher(platform, stagingDir) {
  const path = join(stagingDir, platform.launcher)
  await writeFile(path, platform.launcherBody, 'utf8')

  if (platform.launcher.endsWith('.sh')) {
    chmodSync(path, 0o755)
  }
}

async function buildZip(stagingDir, archivePath) {
  if (process.platform === 'win32') {
    const scriptPath = join(releaseDir, 'build-zip.ps1')
    const safeStaging = stagingDir.replace(/\\/g, '\\\\')
    const safeArchive = archivePath.replace(/\\/g, '\\\\')
    const scriptBody = `Add-Type -AssemblyName System.IO.Compression.FileSystem\n[System.IO.Compression.ZipFile]::CreateFromDirectory("${safeStaging}", "${safeArchive}")\n`
    await writeFile(scriptPath, scriptBody, 'utf8')
    await runCommand('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath])
    await rm(scriptPath, { force: true })
    return
  }

  await runCommand('zip', ['-r', archivePath, '.'], { cwd: stagingDir })
}

function archiveNameFor(platform) {
  return `npm-service-manager-${platform.id}.zip`
}

async function buildPlatform(platform, manifest, summary) {
  const stagingDir = join(releaseDir, `staging-${platform.id}`)
  const archivePath = join(releaseDir, archiveNameFor(platform))

  await ensureCleanDir(stagingDir)

  for (const entry of SOURCE_ENTRIES) {
    await copyEntry(SOURCE_ENTRIES, entry, stagingDir)
  }

  await writePackagedManifest(manifest, platform, stagingDir)
  await writePlatformNotes(platform, stagingDir)
  await writeLauncher(platform, stagingDir)

  await buildZip(stagingDir, archivePath)

  const archiveStat = await stat(archivePath)
  const archiveBytes = archiveStat.size

  const entries = await readdir(stagingDir, { withFileTypes: true })
  const directories = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)

  summary.push({
    id: platform.id,
    os: platform.os,
    cpu: platform.cpu,
    label: platform.label,
    archive: archivePath,
    bytes: archiveBytes,
    launcher: platform.launcher,
    stagingDir,
    directories,
  })

  console.log(`Packaged ${archivePath} (${archiveBytes} bytes) [${platform.label}]`)
}

async function main() {
  if (!existsSync(join(root, 'dist'))) {
    throw new Error('dist/ not found, run `npm run build` before `npm run package`')
  }

  await ensureCleanDir(releaseDir)

  const manifest = await loadManifest()
  const summary = []

  for (const platform of PLATFORMS) {
    // eslint-disable-next-line no-await-in-loop
    await buildPlatform(platform, manifest, summary)
  }

  const createdAt = new Date().toISOString()
  const manifestOut = {
    name: manifest.name,
    version: manifest.version,
    createdAt,
    platforms: summary,
  }

  await writeFile(join(releaseDir, 'manifest.json'), JSON.stringify(manifestOut, null, 2) + '\n', 'utf8')
}

main().catch((error) => {
  console.error(error.message ?? error)
  process.exitCode = 1
})