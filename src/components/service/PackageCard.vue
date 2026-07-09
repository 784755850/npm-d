<script setup lang="ts">
import type { InstalledNpmPackage } from '@/services/localApi'

const props = defineProps<{
  pkg: InstalledNpmPackage
  busy: boolean
  running: boolean
  ignored: boolean
}>()

const emit = defineEmits<{
  start: [pkg: InstalledNpmPackage]
  stop: [pkg: InstalledNpmPackage]
  uninstall: [pkg: InstalledNpmPackage]
  ignore: [pkg: InstalledNpmPackage]
  restore: [pkg: InstalledNpmPackage]
}>()

function iconName(pkg: InstalledNpmPackage) {
  const shortName = pkg.name.split('/').at(-1) ?? pkg.name
  return shortName
    .replace(/^(npm-)/, '')
    .split('-')
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')
}

function statusLabel(pkg: InstalledNpmPackage) {
  if (props.ignored) {
    return '已忽略'
  }

  if (props.running) {
    return '运行中'
  }

  return pkg.bin.length > 0 ? '可启动' : '普通包'
}

function binSummary(pkg: InstalledNpmPackage) {
  return pkg.bin.length > 0 ? pkg.bin.map((bin) => bin.name).join(', ') : '不可启动'
}

function statusText(pkg: InstalledNpmPackage) {
  return pkg.status === 'installed' ? '已安装' : '检测异常'
}

function onIgnoreOrRestore() {
  if (props.ignored) {
    emit('restore', props.pkg)
    return
  }
  emit('ignore', props.pkg)
}
</script>

<template>
  <article class="package-icon-card">
    <div class="app-glyph" aria-hidden="true">{{ iconName(pkg) }}</div>
    <h4>{{ pkg.name }}</h4>
    <span class="package-status-badge">{{ statusLabel(pkg) }}</span>

    <div class="package-quick-actions" aria-label="包快捷操作">
      <button
        class="quick-action primary"
        type="button"
        :aria-label="`启动 ${pkg.name}`"
        :disabled="pkg.bin.length === 0 || running || busy"
        @click="emit('start', pkg)"
      >
        一键启动
      </button>
      <button
        class="quick-action"
        type="button"
        :aria-label="`停止 ${pkg.name}`"
        :disabled="!running || busy"
        @click="emit('stop', pkg)"
      >
        一键关闭
      </button>
      <button
        class="quick-action danger"
        type="button"
        :aria-label="`卸载 ${pkg.name}`"
        :disabled="busy"
        @click="emit('uninstall', pkg)"
      >
        一键卸载
      </button>
      <button
        class="quick-action muted"
        type="button"
        :aria-label="ignored ? `恢复显示 ${pkg.name}` : `隐藏 ${pkg.name}`"
        :disabled="busy"
        @click="onIgnoreOrRestore"
      >
        {{ ignored ? '恢复显示' : '不显示' }}
      </button>
    </div>

    <details class="package-details">
      <summary>查看详情</summary>
      <dl class="detail-grid">
        <dt>版本</dt>
        <dd>v{{ pkg.version }}</dd>
        <dt>状态</dt>
        <dd>{{ statusText(pkg) }}</dd>
        <dt>范围</dt>
        <dd>{{ pkg.scope }}</dd>
        <dt>命令入口</dt>
        <dd>{{ binSummary(pkg) }}</dd>
        <dt>安装目录</dt>
        <dd>{{ pkg.installPath }}</dd>
      </dl>
    </details>
  </article>
</template>

<style scoped>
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