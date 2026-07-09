<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import {
  getLocalSettings,
  getNpmRegistry,
  updateLocalSettings,
  updateNpmRegistry,
} from '@/services/localApi'

const emit = defineEmits<{
  back: []
}>()

const registryOptions = [
  { label: 'npm 官方源', value: 'https://registry.npmjs.org/' },
  { label: '淘宝 npmmirror', value: 'https://registry.npmmirror.com/' },
  { label: '腾讯云', value: 'https://mirrors.cloud.tencent.com/npm/' },
  { label: '华为云', value: 'https://repo.huaweicloud.com/repository/npm/' },
  { label: '自定义源', value: 'custom' },
]

const selectedRegistry = shallowRef(registryOptions[0].value)
const customRegistry = shallowRef('')
const hideIgnoredPackages = shallowRef(true)
const loading = shallowRef(false)
const savingRegistry = shallowRef(false)
const savingDisplay = shallowRef(false)
const message = shallowRef<string | null>(null)
const error = shallowRef<string | null>(null)

const activeRegistry = computed(() => {
  return selectedRegistry.value === 'custom' ? customRegistry.value.trim() : selectedRegistry.value
})

function normalizeRegistry(registry: string) {
  try {
    return new URL(registry).toString()
  } catch {
    return registry
  }
}

function applyLoadedRegistry(registry: string) {
  const normalizedRegistry = normalizeRegistry(registry)
  const knownRegistry = registryOptions.find((option) => normalizeRegistry(option.value) === normalizedRegistry)

  if (knownRegistry) {
    selectedRegistry.value = knownRegistry.value
    customRegistry.value = ''
    return
  }

  selectedRegistry.value = 'custom'
  customRegistry.value = registry
}

async function loadSettingsPage() {
  loading.value = true
  error.value = null

  try {
    const [registry, settings] = await Promise.all([getNpmRegistry(), getLocalSettings()])

    applyLoadedRegistry(registry.registry)
    hideIgnoredPackages.value = settings.hideIgnoredPackages
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '读取设置失败'
  } finally {
    loading.value = false
  }
}

async function saveRegistry() {
  if (!activeRegistry.value) {
    error.value = '请输入可用的 npm 镜像源'
    return
  }

  savingRegistry.value = true
  error.value = null
  message.value = null

  try {
    const result = await updateNpmRegistry({ registry: activeRegistry.value })
    applyLoadedRegistry(result.registry)
    message.value = 'npm 镜像源已保存'
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '保存 npm 镜像源失败'
  } finally {
    savingRegistry.value = false
  }
}

async function saveDisplayPreference() {
  savingDisplay.value = true
  error.value = null
  message.value = null

  try {
    const result = await updateLocalSettings({ hideIgnoredPackages: hideIgnoredPackages.value })
    hideIgnoredPackages.value = result.hideIgnoredPackages
    message.value = '展示偏好已保存'
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '保存展示偏好失败'
  } finally {
    savingDisplay.value = false
  }
}

onMounted(loadSettingsPage)
</script>

<template>
  <main class="settings-page app-page" aria-label="应用设置">
    <header class="page-head app-page-head">
      <button class="back-button app-button ghost" type="button" @click="emit('back')">← 返回</button>
      <div>
        <p class="eyebrow">Settings</p>
        <h2>设置</h2>
      </div>
      <button class="app-button primary" type="button" :disabled="loading" @click="loadSettingsPage">刷新</button>
    </header>

    <p v-if="message" class="settings-message">{{ message }}</p>
    <p v-if="error" class="settings-message error">{{ error }}</p>

    <section class="settings-card app-card" aria-label="npm 镜像源设置">
      <div class="app-section-head">
        <div>
          <h3>npm 镜像源</h3>
          <p>{{ activeRegistry || '请选择当前用于搜索和安装的 registry' }}</p>
        </div>
        <span class="app-pill">{{ loading ? '读取中' : 'Registry' }}</span>
      </div>

      <div class="setting-grid">
        <label class="field">
          <span>预置源</span>
          <select v-model="selectedRegistry">
            <option v-for="option in registryOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>

        <label v-if="selectedRegistry === 'custom'" class="field">
          <span>自定义源 URL</span>
          <input v-model="customRegistry" type="url" placeholder="https://registry.example.com/" />
        </label>

        <button
          class="app-button primary"
          type="button"
          :disabled="savingRegistry || !activeRegistry"
          @click="saveRegistry"
        >
          {{ savingRegistry ? '保存中...' : '保存镜像源' }}
        </button>
      </div>
    </section>

    <section class="settings-card app-card" aria-label="展示偏好设置">
      <div class="app-section-head">
        <div>
          <h3>展示偏好</h3>
          <p>控制已隐藏包是否从默认列表中收起。</p>
        </div>
        <span class="app-pill">Display</span>
      </div>

      <label class="toggle-row">
        <input v-model="hideIgnoredPackages" type="checkbox" @change="saveDisplayPreference" />
        <span>
          <strong>隐藏已忽略包</strong>
          <small>关闭后，已忽略的包会继续出现在列表中，并标记为已忽略。</small>
        </span>
      </label>

      <button class="app-button ghost" type="button" :disabled="savingDisplay" @click="saveDisplayPreference">
        {{ savingDisplay ? '保存中...' : '保存展示偏好' }}
      </button>
    </section>
  </main>
</template>

<style scoped>
.settings-page {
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

.settings-message {
  margin: 0 0 12px;
  padding: 11px 13px;
  border-radius: 16px;
  background: #ecfbf8;
  color: #109383;
  font-size: 12px;
  font-weight: 800;
}

.settings-message.error {
  background: #fff2f2;
  color: #ca3b3b;
}

.setting-grid {
  display: grid;
  gap: 12px;
}

.field {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.field span {
  color: #78908b;
  font-size: 11px;
  font-weight: 800;
}

.field input,
.field select {
  min-width: 0;
  width: 100%;
  border: 1px solid #dcece7;
  border-radius: 14px;
  background: #f8fffd;
  color: #173832;
  font: inherit;
  font-size: 13px;
  outline: none;
  padding: 11px 12px;
}

.field input:focus,
.field select:focus {
  border-color: #20b6a3;
  box-shadow: 0 0 0 3px rgba(32, 182, 163, 0.12);
}

.toggle-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
  align-items: start;
  margin-bottom: 12px;
  padding: 13px;
  border-radius: 18px;
  background: #f7fcfb;
}

.toggle-row input {
  width: 18px;
  height: 18px;
  margin-top: 2px;
  accent-color: #109383;
}

.toggle-row strong {
  display: block;
  color: #173832;
  font-size: 13px;
}

.toggle-row small {
  display: block;
  margin-top: 4px;
  color: #78908b;
  font-size: 11px;
  line-height: 1.45;
}

.back-button {
  white-space: nowrap;
}
</style>
