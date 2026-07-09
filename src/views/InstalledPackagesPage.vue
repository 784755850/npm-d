<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import InstalledPackageList from '@/components/service/InstalledPackageList.vue'
import {
  addIgnoredPackage,
  getInstalledPackages,
  getLocalSettings,
  removeIgnoredPackage,
  startInstalledPackage,
  stopInstalledPackage,
  uninstallInstalledPackage,
} from '@/services/localApi'
import type { InstalledNpmPackage, InstalledPackageListResponse, LocalSettings } from '@/services/localApi'

const emit = defineEmits<{
  back: []
}>()

const packageList = shallowRef<InstalledPackageListResponse | null>(null)
const settings = shallowRef<LocalSettings | null>(null)
const loading = shallowRef(false)
const error = shallowRef<string | null>(null)
const actionMessage = shallowRef<string | null>(null)
const busyPackageName = shallowRef<string | null>(null)
const runningPackageNames = shallowRef<string[]>([])

const packages = computed(() => packageList.value?.packages ?? [])
const ignoredPackageNames = computed(() => settings.value?.ignoredPackages ?? [])

async function loadPackages() {
  loading.value = true
  error.value = null

  try {
    packageList.value = await getInstalledPackages()
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '读取 npm 包列表失败'
  } finally {
    loading.value = false
  }
}

async function loadSettings() {
  try {
    settings.value = await getLocalSettings()
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '读取忽略设置失败'
  }
}

async function loadPageData() {
  loading.value = true
  error.value = null

  try {
    await Promise.all([loadPackages(), loadSettings()])
  } finally {
    loading.value = false
  }
}

async function runPackageAction(
  pkg: InstalledNpmPackage,
  action: () => Promise<unknown>,
  successMessage: string,
  onSuccess?: () => void,
) {
  busyPackageName.value = pkg.name
  error.value = null
  actionMessage.value = null

  try {
    await action()
    onSuccess?.()
    actionMessage.value = successMessage
    await loadPackages()
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'npm 包操作失败'
  } finally {
    busyPackageName.value = null
  }
}

async function startPackage(pkg: InstalledNpmPackage) {
  if (pkg.bin.length === 0) {
    error.value = `${pkg.name} 没有可启动的 bin 命令`
    return
  }

  await runPackageAction(
    pkg,
    () => startInstalledPackage({ name: pkg.name, command: pkg.bin[0].name }),
    `${pkg.name} 已启动`,
    () => {
      runningPackageNames.value = Array.from(new Set([...runningPackageNames.value, pkg.name]))
    },
  )
}

async function ignorePackage(pkg: InstalledNpmPackage) {
  busyPackageName.value = pkg.name
  error.value = null
  actionMessage.value = null

  try {
    settings.value = await addIgnoredPackage({ name: pkg.name })
    actionMessage.value = `${pkg.name} 已标记为不显示`
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '更新忽略列表失败'
  } finally {
    busyPackageName.value = null
  }
}

async function restoreIgnoredPackage(name: string) {
  busyPackageName.value = name
  error.value = null
  actionMessage.value = null

  try {
    settings.value = await removeIgnoredPackage(name)
    actionMessage.value = `${name} 已恢复显示`
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '恢复隐藏包失败'
  } finally {
    busyPackageName.value = null
  }
}

async function stopPackage(pkg: InstalledNpmPackage) {
  await runPackageAction(
    pkg,
    () => stopInstalledPackage({ name: pkg.name }),
    `${pkg.name} 已停止`,
    () => {
      runningPackageNames.value = runningPackageNames.value.filter((name) => name !== pkg.name)
    },
  )
}

async function uninstallPackage(pkg: InstalledNpmPackage) {
  const confirmName = window.prompt(`请输入包名确认卸载：${pkg.name}`)

  if (!confirmName) {
    return
  }

  await runPackageAction(
    pkg,
    () => uninstallInstalledPackage({ name: pkg.name, confirmName }),
    `${pkg.name} 已卸载`,
    () => {
      runningPackageNames.value = runningPackageNames.value.filter((name) => name !== pkg.name)
    },
  )
}

onMounted(loadPageData)
</script>

<template>
  <main class="packages-page app-page" aria-label="已安装服务/包">
    <header class="page-head app-page-head">
      <button class="back-button app-button ghost" type="button" @click="emit('back')">← 返回</button>
      <div>
        <p class="eyebrow">Installed Packages</p>
        <h2>已安装服务/包</h2>
      </div>
      <button class="refresh-button app-button primary" type="button" @click="loadPageData">刷新</button>
    </header>

    <p v-if="actionMessage" class="action-message">{{ actionMessage }}</p>

    <InstalledPackageList
      :packages="packages"
      :global-root="packageList?.globalRoot ?? null"
      :loading="loading"
      :error="error ?? packageList?.error ?? null"
      :busy-package-name="busyPackageName"
      :running-package-names="runningPackageNames"
      :ignored-package-names="ignoredPackageNames"
      @start="startPackage"
      @stop="stopPackage"
      @uninstall="uninstallPackage"
      @ignore="ignorePackage"
      @restore="restoreIgnoredPackage($event.name)"
    />
  </main>
</template>

<style scoped>
.packages-page {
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

.page-head h2 {
  margin: 0;
}

.back-button,
.refresh-button {
  white-space: nowrap;
}

.action-message {
  margin: 0 0 12px;
  padding: 11px 13px;
  border-radius: 16px;
  background: #ecfbf8;
  color: #109383;
  font-size: 12px;
  font-weight: 800;
}
</style>
