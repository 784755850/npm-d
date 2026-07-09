export interface ServiceRuntimeState {
  status: 'running' | 'stopped' | 'starting' | 'error'
  title: string
  description: string
  processName: string
  pid?: number
  uptimeLabel: string
  scanIntervalLabel: string
  autoStartEnabled: boolean
}

export interface MonitorMetric {
  id: string
  label: string
  value: string
  percent: number
}

export interface ServiceEvent {
  id: string
  title: string
  timeLabel: string
}
