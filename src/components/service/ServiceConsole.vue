<script setup lang="ts">
import { computed } from 'vue'
import type { ServiceRuntimeState } from './types'

const props = defineProps<{
  service: ServiceRuntimeState
}>()

const emit = defineEmits<{
  start: []
  stop: []
  restart: []
  refresh: []
}>()

const isRunning = computed(() => props.service.status === 'running')
</script>

<template>
  <section class="service-section app-card" aria-label="服务控制台">
    <div class="section-head app-section-head">
      <div>
        <h3>服务控制台</h3>
        <p>优先展示启动、暂停、重启与运行状态，让用户第一眼确认服务是否可用。</p>
      </div>
      <span class="tag app-pill">主操作</span>
    </div>

    <div class="control-panel">
      <div class="control-state">
        <div>
          <strong>{{ service.title }}</strong>
          <span>
            {{ service.autoStartEnabled ? '开机启动' : '手动启动' }}
            · {{ service.scanIntervalLabel }}
          </span>
        </div>
        <div class="pulse-ring" :class="{ 'is-paused': !isRunning }" aria-hidden="true"></div>
      </div>

      <button
        class="primary-action"
        type="button"
        @click="isRunning ? emit('stop') : emit('start')"
      >
        {{ isRunning ? '停止监控服务' : '启动监控服务' }}
      </button>

      <div class="secondary-row">
        <button class="secondary" type="button" @click="emit('restart')">重启服务</button>
        <button class="secondary" type="button" @click="emit('refresh')">刷新检测</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.service-section {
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

.control-panel {
  display: grid;
  gap: 12px;
}

.control-state {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px;
  border-radius: 20px;
  background: #ecfbf8;
}

.control-state strong {
  display: block;
  font-size: 14px;
}

.control-state span {
  display: block;
  margin-top: 3px;
  color: #78908b;
  font-size: 11px;
}

.pulse-ring {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: rgba(34, 184, 167, 0.18);
}

.pulse-ring::before {
  width: 18px;
  height: 18px;
  content: "";
  border-radius: inherit;
  background: #22b8a7;
  box-shadow: 0 0 0 8px rgba(34, 184, 167, 0.16);
}

.pulse-ring.is-paused {
  background: rgba(120, 144, 139, 0.16);
}

.pulse-ring.is-paused::before {
  background: #78908b;
  box-shadow: 0 0 0 8px rgba(120, 144, 139, 0.12);
}

.primary-action {
  width: 100%;
  height: 64px;
  border: 0;
  border-radius: 22px;
  background: linear-gradient(145deg, #25c7b5, #109383);
  color: #fff;
  font-size: 18px;
  font-weight: 800;
  box-shadow: 0 14px 30px rgba(34, 184, 167, 0.3);
}

.secondary-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.secondary {
  height: 44px;
  border: 1px solid #dcebe8;
  border-radius: 16px;
  background: #f7fcfb;
  color: #173832;
  font-weight: 750;
}
</style>
