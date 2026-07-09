<script setup lang="ts">
const emit = defineEmits<{
  start: []
  refresh: []
  openInstall: []
  openPackages: []
}>()
</script>

<template>
  <section class="quick-panel app-card" aria-label="快捷启动">
    <div class="section-head app-section-head">
      <div>
        <h3>快捷启动</h3>
        <p>常用操作放到首页，服务监控和包管理一触即达。</p>
      </div>
      <span class="tag app-pill">Quick</span>
    </div>

    <div class="quick-grid">
      <button class="quick-action primary" type="button" @click="emit('start')">
        <span class="quick-icon">▶</span>
        <strong>启动监控</strong>
        <small>开启本地 npm 守护</small>
      </button>

      <button class="quick-action" type="button" @click="emit('refresh')">
        <span class="quick-icon">↻</span>
        <strong>刷新检测</strong>
        <small>同步 Node/npm 状态</small>
      </button>

      <button class="quick-action primary" type="button" @click="emit('openInstall')">
        <span class="quick-icon">＋</span>
        <strong>安装服务</strong>
        <small>搜索并安装 npm 包</small>
      </button>

      <button class="quick-action" type="button" @click="emit('openPackages')">
        <span class="quick-icon">▦</span>
        <strong>已安装服务/包</strong>
        <small>查看全局 npm 列表</small>
      </button>

    </div>
  </section>
</template>

<style scoped>
.quick-panel {
  min-width: 0;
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
  margin: 5px 0 0;
  color: #78908b;
  line-height: 1.5;
  font-size: 12px;
}

.tag {
  min-width: max-content;
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.quick-action {
  display: grid;
  align-content: center;
  gap: 7px;
  justify-items: center;
  min-height: 108px;
  padding: 12px 8px;
  border: 1px solid #e2efec;
  border-radius: 20px;
  background: #f7fcfb;
  color: #173832;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}

.quick-action:hover {
  transform: translateY(-2px);
  border-color: #9fe2d8;
  box-shadow: 0 14px 26px rgba(23, 56, 50, 0.09);
}

.quick-action.primary {
  background: linear-gradient(180deg, #e8fbf7 0%, #f7fcfb 100%);
}

.quick-icon {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 16px;
  background: #173832;
  color: #ffffff;
  font-size: 17px;
  font-weight: 900;
}

.quick-action strong {
  font-size: 12px;
}

.quick-action small {
  color: #78908b;
  font-size: 10px;
  line-height: 1.35;
  text-align: center;
}
</style>
