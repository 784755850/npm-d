<script setup lang="ts">
import { computed, onMounted, shallowRef, watch } from 'vue'
import {
  getNpmRegistry,
  installNpmPackage,
  searchNpmPackages,
} from '@/services/localApi'
import type { NpmPackageInstallResult, NpmPackageSearchResult } from '@/services/localApi'

const emit = defineEmits<{
  installed: [result: NpmPackageInstallResult]
}>()

const registry = shallowRef('')
const searchKeyword = shallowRef('')
const searchResults = shallowRef<NpmPackageSearchResult[]>([])
const loadingRegistry = shallowRef(false)
const searching = shallowRef(false)
const installingPackageName = shallowRef<string | null>(null)
const error = shallowRef<string | null>(null)
const message = shallowRef<string | null>(null)
const currentPage = shallowRef(1)
const pageSize = 8

const activeRegistry = computed(() => registry.value.trim())
const canSearch = computed(() => searchKeyword.value.trim().length > 0 && activeRegistry.value.length > 0)
const totalPages = computed(() => Math.max(1, Math.ceil(searchResults.value.length / pageSize)))
const paginatedSearchResults = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize

  return searchResults.value.slice(startIndex, startIndex + pageSize)
})

function goToPreviousPage() {
  currentPage.value = Math.max(1, currentPage.value - 1)
}

function goToNextPage() {
  currentPage.value = Math.min(totalPages.value, currentPage.value + 1)
}

async function loadRegistry() {
  loadingRegistry.value = true
  error.value = null

  try {
    const result = await getNpmRegistry()
    registry.value = result.registry
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '读取 npm 镜像源失败'
  } finally {
    loadingRegistry.value = false
  }
}

async function searchPackages() {
  if (!canSearch.value) {
    error.value = '请输入包名关键词并选择镜像源'
    return
  }

  searching.value = true
  error.value = null
  message.value = null

  try {
    const result = await searchNpmPackages(searchKeyword.value.trim(), activeRegistry.value)
    searchResults.value = result.packages
    currentPage.value = 1
    message.value = result.packages.length > 0 ? `找到 ${result.packages.length} 个包` : '没有找到匹配的 npm 包'
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '搜索 npm 包失败'
  } finally {
    searching.value = false
  }
}

async function installPackage(pkg: NpmPackageSearchResult) {
  installingPackageName.value = pkg.name
  error.value = null
  message.value = null

  try {
    const result = await installNpmPackage({ name: pkg.name, registry: activeRegistry.value })
    message.value = `${pkg.name} 已安装`
    emit('installed', result)
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '安装 npm 包失败'
  } finally {
    installingPackageName.value = null
  }
}

onMounted(loadRegistry)

watch(totalPages, (nextTotalPages) => {
  if (currentPage.value > nextTotalPages) {
    currentPage.value = nextTotalPages
  }
})
</script>

<template>
  <section class="install-panel app-card" aria-label="搜索安装 npm 服务">
    <div class="install-head app-section-head">
      <div>
        <p class="eyebrow">Install Service</p>
        <h3>搜索安装 npm 服务</h3>
        <small>{{ activeRegistry || '正在读取当前 npm 镜像源' }}</small>
      </div>
      <span class="registry-status app-pill">{{ loadingRegistry ? '读取中' : '当前源' }}</span>
    </div>

    <div class="search-row">
      <label class="field search-field">
        <span>搜索包名</span>
        <input
          v-model="searchKeyword"
          type="search"
          placeholder="搜索 npm 包名"
          @keydown.enter.prevent="searchPackages"
        />
      </label>
      <button class="app-button primary" type="button" :disabled="searching || !canSearch" @click="searchPackages">
        {{ searching ? '搜索中...' : '搜索' }}
      </button>
    </div>

    <p v-if="message" class="install-message">{{ message }}</p>
    <p v-if="error" class="install-message error">{{ error }}</p>

    <div v-if="searchResults.length > 0" class="search-results" aria-label="npm 搜索结果">
      <article v-for="pkg in paginatedSearchResults" :key="pkg.name" class="result-card">
        <div>
          <h4>{{ pkg.name }}</h4>
          <p>{{ pkg.description || '暂无描述' }}</p>
          <small>v{{ pkg.version }} · {{ pkg.date || '未知时间' }}</small>
        </div>
        <button
          class="install-button"
          type="button"
          :disabled="installingPackageName === pkg.name"
          @click="installPackage(pkg)"
        >
          {{ installingPackageName === pkg.name ? '安装中...' : '安装' }}
        </button>
      </article>

      <nav v-if="searchResults.length > pageSize" class="pagination" aria-label="搜索结果分页">
        <button type="button" :disabled="currentPage === 1" @click="goToPreviousPage">上一页</button>
        <span>第 {{ currentPage }} / {{ totalPages }} 页</span>
        <button type="button" :disabled="currentPage === totalPages" @click="goToNextPage">下一页</button>
      </nav>
    </div>
  </section>
</template>

<style scoped>
.install-panel {
  margin-bottom: 12px;
}

.install-head {
  align-items: flex-start;
}

.eyebrow {
  margin: 0 0 3px;
  color: #109383;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.install-head h3 {
  margin: 0;
  color: #173832;
  font-size: 17px;
  letter-spacing: -0.03em;
}

.install-head small {
  display: block;
  max-width: 280px;
  margin-top: 5px;
  color: #78908b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: end;
  margin-top: 12px;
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

.install-message {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 14px;
  background: #ecfbf8;
  color: #109383;
  font-size: 12px;
  font-weight: 800;
}

.install-message.error {
  background: #fff2f2;
  color: #ca3b3b;
}

.search-results {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

.result-card {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  align-items: center;
  padding: 12px;
  border: 1px solid #dcece7;
  border-radius: 18px;
  background: #fbfffd;
}

.result-card h4 {
  margin: 0;
  color: #173832;
  font-size: 14px;
}

.result-card p {
  margin: 5px 0;
  color: #617772;
  font-size: 12px;
  line-height: 1.45;
}

.result-card small {
  color: #8aa09b;
  font-size: 11px;
}

.install-button {
  border: 0;
  border-radius: 999px;
  background: #173832;
  color: #ffffff;
  cursor: pointer;
  font-size: 12px;
  font-weight: 900;
  padding: 9px 12px;
  white-space: nowrap;
}

.install-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 2px;
}

.pagination span {
  color: #78908b;
  font-size: 11px;
  font-weight: 800;
}

.pagination button {
  border: 0;
  border-radius: 999px;
  background: #ecfbf8;
  color: #109383;
  cursor: pointer;
  font-size: 12px;
  font-weight: 900;
  padding: 8px 12px;
}

.pagination button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

@media (max-width: 560px) {
  .search-row,
  .result-card {
    grid-template-columns: 1fr;
  }
}
</style>
