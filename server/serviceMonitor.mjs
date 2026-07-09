import { createNpmDetector } from './npmDetector.mjs'

export function createServiceMonitor(options = {}) {
  const detector = options.detector ?? createNpmDetector()
  const now = options.now ?? (() => new Date())
  const setTimer = options.setInterval ?? setInterval
  const clearTimer = options.clearInterval ?? clearInterval
  const scanIntervalMs = options.scanIntervalMs ?? 30000

  let timer = null
  let state = {
    status: 'stopped',
    startedAt: null,
    uptimeMs: 0,
    lastScanAt: null,
    scanIntervalMs,
    pid: process.pid,
    environment: null,
  }

  function refreshUptime() {
    if (state.status !== 'running' || !state.startedAt) {
      return state
    }

    state = {
      ...state,
      uptimeMs: now().getTime() - new Date(state.startedAt).getTime(),
    }

    return state
  }

  async function scan() {
    const environment = await detector.detect()
    state = {
      ...refreshUptime(),
      lastScanAt: environment.checkedAt,
      environment,
    }
    return state
  }

  return {
    async start() {
      if (state.status === 'running') {
        return refreshUptime()
      }

      state = {
        ...state,
        status: 'running',
        startedAt: now().toISOString(),
        uptimeMs: 0,
        pid: process.pid,
      }

      await scan()
      timer = setTimer(() => {
        scan().catch((error) => {
          state = {
            ...refreshUptime(),
            status: 'error',
            error: error.message,
          }
        })
      }, scanIntervalMs)

      return refreshUptime()
    },

    stop() {
      if (timer) {
        clearTimer(timer)
        timer = null
      }

      state = {
        ...refreshUptime(),
        status: 'stopped',
      }

      return state
    },

    async refresh() {
      return scan()
    },

    getStatus() {
      return refreshUptime()
    },
  }
}
