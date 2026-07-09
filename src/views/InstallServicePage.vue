<script setup lang="ts">
import { shallowRef } from 'vue'
import NpmInstallPanel from '@/components/service/NpmInstallPanel.vue'
import type { NpmPackageInstallResult } from '@/services/localApi'

const emit = defineEmits<{
  back: []
  openPackages: []
}>()

const installMessage = shallowRef<string | null>(null)

function handlePackageInstalled(result: NpmPackageInstallResult) {
  installMessage.value = `${result.name} 已安装，可以去已安装服务/包中启动或管理`
}
</script>

<template>
  <main class="install-page app-page" aria-label="安装 npm 服务">
    <header class="page-head app-page-head">
      <button class="back-button app-button ghost" type="button" @click="emit('back')">← 返回</button>
      <div>
        <p class="eyebrow">Install Service</p>
        <h2>安装服务</h2>
      </div>
      <button class="app-button primary" type="button" @click="emit('openPackages')">已安装</button>
    </header>

    <section class="guide-card app-card" aria-label="安装说明">
      <div class="app-section-head">
        <div>
          <h3>先搜索，再安装</h3>
          <p>这里专注安装 npm 服务。镜像源等配置已放到设置页，避免安装流程被打断。</p>
        </div>
        <span class="app-pill">Install</span>
      </div>
    </section>

    <p v-if="installMessage" class="install-page-message">{{ installMessage }}</p>

    <NpmInstallPanel @installed="handlePackageInstalled" />
  </main>
</template>

<style scoped>
.install-page {
  display: grid;
  gap: 0;
}

.page-head {
  margin-top: 0;
}

.eyebrow {
  margin: 0 0 3px;
  color: #109383;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.install-page-message {
  margin: 0 0 12px;
  padding: 11px 13px;
  border-radius: 16px;
  background: #ecfbf8;
  color: #109383;
  font-size: 12px;
  font-weight: 800;
}

.back-button {
  white-space: nowrap;
}
</style>
