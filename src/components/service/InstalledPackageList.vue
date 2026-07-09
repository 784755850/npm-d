<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import type { InstalledNpmPackage } from '@/services/localApi'
import { buildPackageListModel, type PackageFilter } from './packageListModel'

const props = defineProps<{
  packages: InstalledNpmPackage[]
  globalRoot: string | null
  loading?: boolean
  error?: string | null
  busyPackageName?: string | null
  runningPackageNames?: string[]
  ignoredPackageNames?: string[]
}>()

const emit = defineEmits<{
  start: [pkg: InstalledNpmPackage]
  stop: [pkg: InstalledNpmPackage]
  uninstall: [pkg: InstalledNpmPackage]
  ignore: [pkg: InstalledNpmPackage]
  restore: [pkg: InstalledNpmPackage]
}>()

const searchKeyword = shallowRef('')
const activeFilter = shallowRef<PackageFilter>('all')
const collapsedGroups = shallowRef<Set<string>>(new Set())
const currentPage = shallowRef(1)
const pageSize = 8

const filters: Array<{ id: PackageFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'running', label: '运行中' },
  { id: 'runnable', label: '可启动' },
  { id: 'plain', label: '普通包' },
  { id: 'hidden', label: '隐藏应用' },
]

const runningPackageSet = computed(() => new Set(props.runningPackageNames ?? []))
const ignoredPackageSet = computed(() => new Set(props.ignoredPackageNames ?? []))

const packageListModel = computed(() => {
  return buildPackageListModel({
    packages: props.packages,
    activeFilter: activeFilter.value,
    searchKeyword: searchKeyword.value,
    runningPackageNames: props.runningPackageNames,
    ignoredPackageNames: props.ignoredPackageNames,
    currentPage: currentPage.value,
    pageSize,
  })
})

const visiblePackages = computed(() => packageListModel.value.visiblePackages)
const totalPages = computed(() => packageListModel.value.totalPages)
const groupedPackages = computed(() => packageListModel.value.groups)

function toggleGroup(groupId: string) {
  const nextCollapsedGroups = new Set(collapsedGroups.value)

  if (nextCollapsedGroups.has(groupId)) {
    nextCollapsedGroups.delete(groupId)
  } else {
    nextCollapsedGroups.add(groupId)
  }

  collapsedGroups.value = nextCollapsedGroups
}

function goToPreviousPage() {
  currentPage.value = Math.max(1, currentPage.value - 1)
}

function goToNextPage() {
  currentPage.value = Math.min(totalPages.value, currentPage.value + 1)
}

function isRunningPackage(pkg: InstalledNpmPackage) {
  return runningPackageSet.value.has(pkg.name)
}

function isIgnoredPackage(pkg: InstalledNpmPackage) {
  return ignoredPackageSet.value.has(pkg.name)
}

function packageIconName(pkg: InstalledNpmPackage) {
  const shortName = pkg.name.split('/').at(-1) ?? pkg.name
  return shortName
    .replace(/^(npm-)/, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')
}

function packageStatusLabel(pkg: InstalledNpmPackage) {
  if (isIgnoredPackage(pkg)) {
    return '已忽略'
  }

  if (isRunningPackage(pkg)) {
    return '运行中'
  }

  return pkg.bin.length > 0 ? '可启动' : '普通包'
}

watch([searchKeyword, activeFilter], () => {
  currentPage.value = 1
})

watch(totalPages, (nextTotalPages) => {
  if (currentPage.value > nextTotalPages) {
    currentPage.value = nextTotalPages
  }
})
</script>

<template>
  <section class="package-section app-card" aria-label="已安装服务/包">
    <div class="section-head app-section-head">
      <div>
        <h3>已安装服务/包</h3>
        <p>{{ globalRoot ?? '等待读取全局 npm 安装目录' }}</p>
      </div>
      <span class="count-pill app-pill">{{ packages.length }} 个</span>
    </div>

    <div class="package-toolbar" aria-label="包列表搜索和筛选">
      <label class="search-box">
        <span>搜索</span>
        <input v-model="searchKeyword" type="search" placeholder="搜索包名" />
      </label>

      <div class="filter-tabs" role="tablist" aria-label="包类型筛选">
        <button
          v-for="filter in filters"
          :key="filter.id"
          class="filter-tab"
          :class="{ active: activeFilter === filter.id }"
          type="button"
          @click="activeFilter = filter.id"
        >
          {{ filter.label }}
        </button>
      </div>
    </div>

    <div v-if="loading" class="empty-state">正在同步本机 npm 安装列表...</div>
    <div v-else-if="error" class="empty-state error">{{ error }}</div>
    <div v-else-if="packages.length === 0" class="empty-state">暂未检测到全局 npm 包</div>
    <div v-else-if="visiblePackages.length === 0" class="empty-state">没有匹配的 npm 包，换个关键词试试</div>

    <div v-else class="package-list">
      <section v-for="group in groupedPackages" :key="group.id" class="package-group">
        <button class="group-head" type="button" @click="toggleGroup(group.id)">
          <span class="group-caret">{{ collapsedGroups.has(group.id) ? '+' : '-' }}</span>
          <span>
            <strong>{{ group.title }}</strong>
            <small>{{ group.description }}</small>
          </span>
          <span class="group-count">{{ group.packages.length }}</span>
        </button>

        <div v-if="!collapsedGroups.has(group.id)" class="package-icon-grid">
          <article v-for="pkg in group.packages" :key="pkg.name" class="package-icon-card">
            <div class="app-glyph" aria-hidden="true">{{ packageIconName(pkg) }}</div>
            <h4>{{ pkg.name }}</h4>
            <span class="package-status-badge">{{ packageStatusLabel(pkg) }}</span>

            <div class="package-quick-actions" aria-label="包快捷操作">
              <button
                class="quick-action primary"
                type="button"
                :aria-label="`启动 ${pkg.name}`"
                :disabled="pkg.bin.length === 0 || isRunningPackage(pkg) || busyPackageName === pkg.name"
                @click="emit('start', pkg)"
              >
                一键启动
              </button>
              <button
                class="quick-action"
                type="button"
                :aria-label="`停止 ${pkg.name}`"
                :disabled="!isRunningPackage(pkg) || busyPackageName === pkg.name"
                @click="emit('stop', pkg)"
              >
                一键关闭
              </button>
              <button
                class="quick-action danger"
                type="button"
                :aria-label="`卸载 ${pkg.name}`"
                :disabled="busyPackageName === pkg.name"
                @click="emit('uninstall', pkg)"
              >
                一键卸载
              </button>
              <button
                class="quick-action muted"
                type="button"
                :aria-label="isIgnoredPackage(pkg) ? `恢复显示 ${pkg.name}` : `隐藏 ${pkg.name}`"
                :disabled="busyPackageName === pkg.name"
                @click="isIgnoredPackage(pkg) ? emit('restore', pkg) : emit('ignore', pkg)"
              >
                {{ isIgnoredPackage(pkg) ? '恢复显示' : '不显示' }}
              </button>
            </div>

            <details class="package-details">
              <summary>查看详情</summary>
              <dl class="detail-grid">
                <dt>版本</dt>
                <dd>v{{ pkg.version }}</dd>
                <dt>状态</dt>
                <dd>{{ pkg.status === 'installed' ? '已安装' : '检测异常' }}</dd>
                <dt>范围</dt>
                <dd>{{ pkg.scope }}</dd>
                <dt>命令入口</dt>
                <dd>{{ pkg.bin.length > 0 ? pkg.bin.map((bin) => bin.name).join(', ') : '不可启动' }}</dd>
                <dt>安装目录</dt>
                <dd>{{ pkg.installPath }}</dd>
              </dl>
            </details>
          </article>
        </div>
      </section>
    </div>

    <nav v-if="visiblePackages.length > pageSize" class="pagination" aria-label="包列表分页">
      <button type="button" :disabled="currentPage === 1" @click="goToPreviousPage">上一页</button>
      <span>第 {{ currentPage }} / {{ totalPages }} 页</span>
      <button type="button" :disabled="currentPage === totalPages" @click="goToNextPage">下一页</button>
    </nav>
  </section>
</template>

<style scoped>
.package-section {
  margin-top: 0;
}

.section-head {
  min-width: 0;
}

.section-head h3 {
  margin: 0;
  color: #173832;
  font-size: 17px;
  letter-spacing: -0.03em;
}

.section-head p {
  max-width: 280px;
  margin: 5px 0 0;
  color: #78908b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
}

.count-pill {
  min-width: max-content;
}

.package-toolbar {
  display: grid;
  gap: 12px;
  margin-bottom: 16px;
}

.search-box {
  display: grid;
  gap: 7px;
}

.search-box span {
  color: #78908b;
  font-size: 11px;
  font-weight: 800;
}

.search-box input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #dcebe8;
  border-radius: 16px;
  padding: 11px 12px;
  background: #f7fcfb;
  color: #173832;
  outline: none;
}

.search-box input:focus {
  border-color: #7dd8cd;
  box-shadow: 0 0 0 3px rgba(16, 147, 131, 0.1);
}

.filter-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.filter-tab {
  border: 0;
  border-radius: 999px;
  padding: 9px 8px;
  background: #edf5f3;
  color: #5c746f;
  font-size: 11px;
  font-weight: 900;
  cursor: pointer;
}

.filter-tab.active {
  background: #173832;
  color: #ffffff;
}

.empty-state {
  padding: 18px 14px;
  border-radius: 18px;
  background: #f7fcfb;
  color: #78908b;
  text-align: center;
  font-size: 12px;
}

.empty-state.error {
  background: #fff6f3;
  color: #ba5a42;
}

.package-list {
  display: grid;
  gap: 12px;
  max-height: 420px;
  overflow: auto;
  padding-right: 2px;
}

.pagination {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: 10px;
  align-items: center;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e7f1ef;
}

.pagination span {
  color: #5c746f;
  font-size: 12px;
  font-weight: 900;
  white-space: nowrap;
}

.pagination button {
  border: 0;
  border-radius: 14px;
  padding: 10px 12px;
  background: #173832;
  color: #ffffff;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}

.pagination button:disabled {
  background: #edf5f3;
  color: #9cafaa;
  cursor: not-allowed;
}

.package-group {
  display: grid;
  gap: 8px;
}

.group-head {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 10px;
  align-items: center;
  width: 100%;
  border: 0;
  border-radius: 16px;
  padding: 10px 12px;
  background: #edf5f3;
  color: #173832;
  text-align: left;
  cursor: pointer;
}

.group-head strong {
  display: block;
  font-size: 13px;
}

.group-head small {
  display: block;
  margin-top: 2px;
  color: #78908b;
  font-size: 10px;
}

.group-caret,
.group-count {
  display: grid;
  width: 25px;
  height: 25px;
  place-items: center;
  border-radius: 999px;
  background: #ffffff;
  color: #109383;
  font-size: 12px;
  font-weight: 900;
}

.package-icon-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.package-icon-card {
  display: grid;
  gap: 10px;
  align-content: start;
  min-width: 0;
  padding: 12px;
  border: 1px solid #e7f1ef;
  border-radius: 20px;
  background: linear-gradient(180deg, #fbfffe 0%, #f7fcfb 100%);
  box-shadow: 0 14px 28px rgba(35, 88, 78, 0.06);
}

.app-glyph {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  justify-self: center;
  border-radius: 18px;
  background:
    radial-gradient(circle at 28% 22%, rgba(255, 255, 255, 0.78), transparent 28%),
    linear-gradient(135deg, #173832 0%, #109383 100%);
  color: #ffffff;
  padding: 6px;
  box-sizing: border-box;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: -0.04em;
  line-height: 1.05;
  overflow: hidden;
  text-align: center;
  text-transform: lowercase;
  box-shadow: 0 12px 24px rgba(16, 147, 131, 0.22);
}

.package-icon-card h4 {
  margin: 0;
  color: #173832;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
  font-size: 13px;
  letter-spacing: -0.03em;
}

.package-status-badge {
  justify-self: center;
  padding: 5px 9px;
  border-radius: 999px;
  background: #edf5f3;
  color: #5c746f;
  font-size: 11px;
  font-weight: 900;
}

.package-quick-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.quick-action {
  min-height: 34px;
  border: 0;
  border-radius: 12px;
  padding: 8px 6px;
  background: #edf5f3;
  color: #173832;
  font-size: 11px;
  font-weight: 900;
  cursor: pointer;
}

.quick-action.primary {
  background: #173832;
  color: #ffffff;
}

.quick-action.danger {
  background: #fff0ec;
  color: #b85037;
}

.quick-action.muted {
  background: #f4f1ec;
  color: #7b6d57;
}

.quick-action:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.package-details {
  min-width: 0;
  border-radius: 14px;
  background: #ffffff;
  color: #78908b;
  font-size: 11px;
}

.package-details summary {
  padding: 8px 10px;
  cursor: pointer;
  font-weight: 800;
  text-align: center;
}

.detail-grid {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 7px 9px;
  margin: 0;
  padding: 0 10px 10px;
}

.detail-grid dt {
  color: #78908b;
  font-weight: 800;
}

.detail-grid dd {
  min-width: 0;
  margin: 0;
  color: #173832;
  overflow-wrap: anywhere;
  line-height: 1.45;
}
</style>
