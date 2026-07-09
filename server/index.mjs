import { createLocalApiServer } from './localApiServer.mjs'

const port = Number.parseInt(process.env.LOCAL_API_PORT ?? '4174', 10)
const host = process.env.LOCAL_API_HOST ?? '127.0.0.1'

const api = createLocalApiServer({ port, host })
const { server } = await api.listen(port, host)

console.log(`npm local api listening at http://${host}:${port}`)

function shutdown() {
  server.close(() => {
    console.log('npm local api stopped')
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
