<script setup lang="ts">
import { computed, onMounted, onUpdated, shallowRef } from 'vue'
import ServiceConsole from '@/components/service/ServiceConsole.vue'
import RealtimeMonitor from '@/components/service/RealtimeMonitor.vue'
import QuickLaunchPanel from '@/components/service/QuickLaunchPanel.vue'
import {
  getNpmStatus,
  getServiceMonitorStatus,
  refreshServiceMonitor,
  startServiceMonitor,
  stopServiceMonitor,
} from '@/services/localApi'
import type { LocalNpmStatus, LocalServiceStatus } from '@/services/localApi'
import type { MonitorMetric, ServiceEvent, ServiceRuntimeState } from '@/components/service/types'

const emit = defineEmits<{
  openInstall: []
  openPackages: []
}>()

const npmStatus = shallowRef<LocalNpmStatus | null>(null)
const monitorStatus = shallowRef<LocalServiceStatus | null>(null)
const lastError = shallowRef<string | null>(null)

function logDashboardRenderCheckpoint(checkpoint: string, details: Record<string, unknown> = {}) {
  if (!import.meta.env.DEV) {
    return
  }

  console.debug('[render][dashboard]', checkpoint, {
    npmAvailable: npmStatus.value?.available ?? null,
    packageCount: npmStatus.value?.packageCount ?? null,
    monitorStatus: monitorStatus.value?.status ?? null,
    hasError: Boolean(lastError.value),
    ...details,
  })
}

function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600).toString().padStart(2, '0')
  const minutes = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')

  return `${hours}:${minutes}:${seconds}`
}

const service = computed<ServiceRuntimeState>(() => {
  const status = monitorStatus.value?.status ?? 'stopped'
  const environment = monitorStatus.value?.environment ?? npmStatus.value
  const isRunning = status === 'running'

  return {
    status,
    title: isRunning ? '自动监控已开启' : '监控服务未启动',
    description: environment?.available
      ? `Node ${environment.nodeVersion} · npm ${environment.npmVersion}`
      : environment?.error ?? lastError.value ?? '等待连接本地 npm 服务',
    processName: 'npm-service-agent',
    pid: monitorStatus.value?.pid,
    uptimeLabel: formatDuration(monitorStatus.value?.uptimeMs ?? 0),
    scanIntervalLabel: `每 ${Math.round((monitorStatus.value?.scanIntervalMs ?? 30000) / 1000)} 秒扫描一次`,
    autoStartEnabled: isRunning,
  }
})

const metrics = computed<MonitorMetric[]>(() => {
  const environment = monitorStatus.value?.environment ?? npmStatus.value
  const packageCount = environment?.packageCount ?? 0

  return [
    { id: 'node', label: 'Node 版本', value: environment?.nodeVersion ?? '未检测', percent: environment?.available ? 100 : 8 },
    { id: 'npm', label: 'npm 版本', value: environment?.npmVersion ?? '未检测', percent: environment?.available ? 100 : 8 },
    { id: 'packages', label: '全局包数量', value: String(packageCount), percent: Math.min(100, Math.max(8, packageCount * 3)) },
    { id: 'uptime', label: '服务运行', value: service.value.uptimeLabel, percent: monitorStatus.value?.status === 'running' ? 72 : 8 },
  ]
})

const events = computed<ServiceEvent[]>(() => [
  {
    id: 'connection',
    title: npmStatus.value?.available ? '本地 npm 环境已连接' : '等待本地 npm 检测',
    timeLabel: npmStatus.value?.checkedAt ? '刚刚' : '未开始',
  },
  {
    id: 'monitor',
    title: monitorStatus.value?.status === 'running' ? '监控服务运行中' : '监控服务未启动',
    timeLabel: monitorStatus.value?.lastScanAt ? '刚刚' : '待启动',
  },
  {
    id: 'packages',
    title: `检测到 ${npmStatus.value?.packageCount ?? 0} 个全局 npm 包`,
    timeLabel: npmStatus.value?.available ? '已同步' : '无数据',
  },
])

async function loadInitialState() {
  logDashboardRenderCheckpoint('load-initial-start')

  try {
    lastError.value = null
    const [status, monitor] = await Promise.all([
      getNpmStatus(),
      getServiceMonitorStatus(),
    ])

    npmStatus.value = status
    monitorStatus.value = monitor
    logDashboardRenderCheckpoint('load-initial-success', {
      npmAvailable: status.available,
      packageCount: status.packageCount,
      monitorStatus: monitor.status,
    })
  } catch (error) {
    lastError.value = error instanceof Error ? error.message : '本地 API 连接失败'
    logDashboardRenderCheckpoint('load-initial-error', {
      error: lastError.value,
    })
  }
}

async function startService() {
  logDashboardRenderCheckpoint('action-start-service')
  monitorStatus.value = await startServiceMonitor()
  npmStatus.value = monitorStatus.value.environment ?? npmStatus.value
  logDashboardRenderCheckpoint('action-start-service-success', {
    monitorStatus: monitorStatus.value.status,
    pid: monitorStatus.value.pid,
  })
}

async function stopService() {
  logDashboardRenderCheckpoint('action-stop-service')
  monitorStatus.value = await stopServiceMonitor()
  logDashboardRenderCheckpoint('action-stop-service-success', {
    monitorStatus: monitorStatus.value.status,
  })
}

async function restartService() {
  logDashboardRenderCheckpoint('action-restart-service')
  await stopServiceMonitor()
  monitorStatus.value = await startServiceMonitor()
  npmStatus.value = monitorStatus.value.environment ?? npmStatus.value
  logDashboardRenderCheckpoint('action-restart-service-success', {
    monitorStatus: monitorStatus.value.status,
    pid: monitorStatus.value.pid,
  })
}

async function refreshService() {
  logDashboardRenderCheckpoint('action-refresh-service')
  monitorStatus.value = await refreshServiceMonitor()
  npmStatus.value = monitorStatus.value.environment ?? npmStatus.value
  logDashboardRenderCheckpoint('action-refresh-service-success', {
    monitorStatus: monitorStatus.value.status,
    packageCount: monitorStatus.value.environment?.packageCount ?? npmStatus.value?.packageCount ?? null,
  })
}

onMounted(() => {
  logDashboardRenderCheckpoint('mounted')
  void loadInitialState()
})

onUpdated(() => {
  logDashboardRenderCheckpoint('updated')
})
</script>

<template>
  <main class="dashboard app-page" aria-label="NPM 服务管理">
    <ServiceConsole
      :service="service"
      @start="startService"
      @stop="stopService"
      @restart="restartService"
      @refresh="refreshService"
    />

    <QuickLaunchPanel
      @start="startService"
      @refresh="refreshService"
      @open-install="emit('openInstall')"
      @open-packages="emit('openPackages')"
    />

    <RealtimeMonitor :metrics="metrics" />

    <section class="event-section app-card" aria-label="最近事件">
      <div class="section-head app-section-head">
        <div>
          <h3>最近事件</h3>
          <p>只展示关键事件，完整日志从日志入口查看。</p>
        </div>
        <span class="tag app-pill">日志</span>
      </div>

      <div class="log-list">
        <div v-for="event in events" :key="event.id" class="log-item">
          <span class="log-dot"></span>
          <strong>{{ event.title }}</strong>
          <span>{{ event.timeLabel }}</span>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.dashboard {
  min-width: 0;
}

.event-section {
  min-width: 0;
}

.section-head {
  min-width: 0;
}

.section-head h3 {
  margin: 0;
  font-size: 17px;
  letter-spacing: -0.03em;
}

.section-head p {
  margin: 5px 0 0;
  color: #78908b;
  line-height: 1.5;
  font-size: 12px;
}

.tag {
  min-width: max-content;
}

.log-list {
  display: grid;
  gap: 9px;
}

.log-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 9px;
  align-items: center;
  padding: 10px 11px;
  border-radius: 15px;
  background: #f7fcfb;
  color: #78908b;
  font-size: 11px;
}

.log-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #22b8a7;
}

.log-item strong {
  color: #173832;
  font-size: 12px;
}
</style>
