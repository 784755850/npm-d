// Shared child-process supervisor used by `dev-all.mjs` and
// `start-production.mjs`. Each script defines a list of
// `{ name, command, args }` process descriptors, calls `supervise()`,
// and the supervisor handles spawning, propagating exit codes, and
// shutting every child down on SIGINT/SIGTERM.

import { spawn } from 'node:child_process'

function startChild({ name, command, args, env }) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    env: env ?? process.env,
  })

  child.on('exit', (code, signal) => {
    if (signal) {
      return
    }

    if (code && code !== 0) {
      console.error(`${name} exited with code ${code}`)
      shutdown(code)
    }
  })

  return child
}

export function supervise(processes) {
  const children = processes.map(startChild)

  function shutdown(code = 0) {
    for (const child of children) {
      if (!child.killed) {
        child.kill()
      }
    }

    process.exit(code)
  }

  process.on('SIGINT', () => shutdown(0))
  process.on('SIGTERM', () => shutdown(0))

  return { children, shutdown }
}