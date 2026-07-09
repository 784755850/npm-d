// Production-mode launcher for the distributed zip bundle: starts the
// local API on 4174 and serves the built SPA via `vite preview` on 4173.
// Used by `start.cmd` / `start.sh` shipped in release artifacts.

import { supervise } from './processSupervisor.mjs'

supervise([
  { name: 'local-api', command: 'node', args: ['scripts/start-local-api.mjs'] },
  { name: 'vite-preview', command: 'node', args: ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'] },
])