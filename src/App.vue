<script setup lang="ts">
import { onMounted, onUpdated, shallowRef, watch } from 'vue'
import NpmServiceDashboard from '@/views/NpmServiceDashboard.vue'
import InstallServicePage from '@/views/InstallServicePage.vue'
import InstalledPackagesPage from '@/views/InstalledPackagesPage.vue'
import SettingsPage from '@/views/SettingsPage.vue'

const currentPage = shallowRef<'dashboard' | 'install' | 'packages' | 'settings'>('dashboard')

function logAppRenderCheckpoint(checkpoint: string, details: Record<string, unknown> = {}) {
  if (!import.meta.env.DEV) {
    return
  }

  console.debug('[render][app-shell]', checkpoint, {
    currentPage: currentPage.value,
    ...details,
  })
}

function openPackagesPage() {
  currentPage.value = 'packages'
}

function openInstallPage() {
  currentPage.value = 'install'
}

function openSettingsPage() {
  currentPage.value = 'settings'
}

function openDashboard() {
  currentPage.value = 'dashboard'
}

onMounted(() => {
  logAppRenderCheckpoint('mounted')
})

onUpdated(() => {
  logAppRenderCheckpoint('updated')
})

watch(currentPage, (nextPage, previousPage) => {
  logAppRenderCheckpoint('page-change', {
    from: previousPage,
    to: nextPage,
  })
})
</script>

<template>
  <main class="stage" aria-label="NPM 本地服务管理器">
    <section class="shell app-shell">
      <header class="topbar app-topbar">
        <div class="brand">
          <div class="brand-mark">npm</div>
          <div>
            <p class="eyebrow">Local Package Service</p>
            <h1>NPM 服务管理</h1>
          </div>
        </div>
        <button
          class="settings app-icon-button"
          type="button"
          aria-label="打开设置"
          @click="openSettingsPage"
        >
          ⚙
        </button>
      </header>

      <section v-if="currentPage === 'dashboard'" class="status-card app-hero-card" aria-label="本机服务状态">
        <div class="status-row app-hero-row">
          <span class="status-pill"><span class="dot"></span>监控服务运行中</span>
          <span class="status-pill">macOS</span>
        </div>
        <h2>本地 npm 服务正在守护</h2>
        <p class="hint">实时监听全局包、命令入口、版本变化与服务进程状态。</p>
        <div class="service-command">
          <div>
            <strong>npm-service-agent</strong>
            <span>PID 4821 · 已运行 02:18:34</span>
          </div>
          <button class="mini-action app-button light" type="button">重启</button>
        </div>
      </section>

      <NpmServiceDashboard
        v-if="currentPage === 'dashboard'"
        @open-install="openInstallPage"
        @open-packages="openPackagesPage"
      />
      <InstallServicePage
        v-else-if="currentPage === 'install'"
        @back="openDashboard"
        @open-packages="openPackagesPage"
      />
      <InstalledPackagesPage
        v-else-if="currentPage === 'packages'"
        @back="openDashboard"
      />
      <SettingsPage
        v-else-if="currentPage === 'settings'"
        @back="openDashboard"
      />
    </section>
  </main>
</template>
