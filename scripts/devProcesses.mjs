export function createDevProcessDefinitions(nodeExecutable = process.execPath) {
  return [
    {
      name: 'api',
      command: nodeExecutable,
      args: ['scripts/start-local-api.mjs'],
    },
    {
      name: 'web',
      command: nodeExecutable,
      args: ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1'],
    },
  ]
}
