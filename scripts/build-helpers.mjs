// Shared helpers used by `build-artifact.mjs`, `build-sea.mjs`, and the
// per-platform launcher templates. Centralizes the platform id list,
// launcher templates, and host detection so that adding a new target
// (e.g. linux-arm64) requires touching a single file.
//
// Platform ids intentionally use the same short identifiers that CI
// matrix jobs (`win-x64` / `linux-x64` / `macos-x64` / `macos-arm64`)
// and Release artifact filenames already use, so this module doesn't
// own any new naming convention.

export const PLATFORM_IDS = Object.freeze(['win-x64', 'linux-x64', 'macos-x64', 'macos-arm64'])

export function isWindowsPlatform(id) {
  return id === 'win-x64'
}

export function platformExeExtension(id) {
  return isWindowsPlatform(id) ? '.exe' : ''
}

export function archiveBaseName(id) {
  return `npm-service-manager-${id}`
}

// Build the body of the `start.cmd` / `start.sh` launcher for one
// platform. Two reasons this lives in one place:
//
//  1. The four PLATFORM entries in build-artifact.mjs share ~95% of
//     their launcher text; any tweak (e.g. pinning a Node version) used
//     to mean editing four copies.
//  2. The same launcher is shipped to users, so any inconsistency
//     between platforms surfaces as a confusing first-run experience.
export function buildLauncherBody(id) {
  if (isWindowsPlatform(id)) {
    return (
      '@ECHO OFF\r\n' +
      'REM Start the packaged npm-service-manager on Windows.\r\n' +
      'IF NOT EXIST node_modules (\r\n' +
      '  echo Installing production dependencies...\r\n' +
      '  CALL npm.cmd install --omit=dev\r\n' +
      ')\r\n' +
      'CALL npm.cmd run start\r\n'
    )
  }

  return (
    '#!/usr/bin/env bash\n' +
    'set -euo pipefail\n' +
    'cd "$(dirname "$0")"\n' +
    'if [ ! -d node_modules ]; then\n' +
    '  echo "Installing production dependencies..."\n' +
    '  npm install --omit=dev\n' +
    'fi\n' +
    'exec npm run start\n'
  )
}

export function buildLauncherFilename(id) {
  return isWindowsPlatform(id) ? 'start.cmd' : 'start.sh'
}

// Resolve the host machine to one of the supported platform ids. Used
// by `build-sea.mjs` to name the single-platform SEA EXE.
export function hostPlatformId(platform = process.platform, arch = process.arch) {
  if (platform === 'win32') return 'win-x64'
  if (platform === 'darwin') return arch === 'arm64' ? 'macos-arm64' : 'macos-x64'
  return 'linux-x64'
}