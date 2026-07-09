// Local dev orchestrator: starts the local API on 4174 and the Vite dev
// server on 5173, forwarding SIGINT/SIGTERM so both processes shut down
// cleanly when the developer presses Ctrl+C.

import { supervise } from './processSupervisor.mjs'

supervise([
  { name: 'local-api', command: 'node', args: ['scripts/start-local-api.mjs'] },
  { name: 'vite', command: 'node', args: ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5173', '--strictPort'] },
])