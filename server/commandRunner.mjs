import { execFile } from 'node:child_process'

export function resolveCommandName(command, platform = process.platform) {
  return command
}

function quoteWindowsShellArg(value) {
  if (/^[a-zA-Z0-9._:=/\\-]+$/.test(value)) {
    return value
  }

  return `"${value.replaceAll('"', '\\"')}"`
}

export function createWindowsShellInvocation(command, args, shell = process.env.ComSpec ?? 'cmd.exe') {
  return {
    command: shell,
    args: ['/d', '/s', '/c', [command, ...args].map(quoteWindowsShellArg).join(' ')],
  }
}

function createInvocation(command, args, platform = process.platform) {
  if (platform === 'win32' && (command === 'npm' || command === 'npx')) {
    return createWindowsShellInvocation(command, args)
  }

  return {
    command: resolveCommandName(command, platform),
    args,
  }
}

export { createInvocation }

export function runCommand(command, args = [], options = {}) {
  const timeout = options.timeout ?? 15000
  const invocation = createInvocation(command, args)

  return new Promise((resolve, reject) => {
    execFile(invocation.command, invocation.args, { timeout, windowsHide: true }, (error, stdout, stderr) => {
      if (error) {
        error.stdout = stdout
        error.stderr = stderr
        reject(error)
        return
      }

      resolve({
        stdout,
        stderr,
        exitCode: 0,
      })
    })
  })
}
