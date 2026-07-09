<script setup lang="ts">
import type { MonitorMetric } from './types'

defineProps<{
  metrics: MonitorMetric[]
}>()
</script>

<template>
  <section class="monitor-section app-card" aria-label="实时监控">
    <div class="section-head app-section-head">
      <div>
        <h3>实时监控</h3>
        <p>把资源占用、扫描结果和异常提示放在主操作之后，便于快速判断服务质量。</p>
      </div>
      <span class="tag app-pill">Live</span>
    </div>

    <div class="monitor-grid">
      <article v-for="metric in metrics" :key="metric.id" class="monitor-card">
        <span>{{ metric.label }}</span>
        <strong>{{ metric.value }}</strong>
        <div class="meter" aria-hidden="true">
          <span class="meter-fill" :style="{ width: `${metric.percent}%` }"></span>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.monitor-section {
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

.monitor-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.monitor-card {
  padding: 14px;
  border-radius: 19px;
  background: #f7fcfb;
}

.monitor-card span {
  color: #78908b;
  font-size: 11px;
}

.monitor-card strong {
  display: block;
  margin-top: 6px;
  font-size: 22px;
  letter-spacing: -0.05em;
}

.meter {
  height: 7px;
  overflow: hidden;
  margin-top: 10px;
  border-radius: 999px;
  background: #d9efeb;
}

.meter-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22d2be, #86eadb);
}
</style>
