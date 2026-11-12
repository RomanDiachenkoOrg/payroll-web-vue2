<template>
  <div class="bar-chart" role="img" :aria-label="ariaLabel">
    <div v-for="item in normalized" :key="item.label" class="bar-row">
      <div class="bar-label">{{ item.label }}</div>
      <div class="bar-track">
        <div class="bar-fill" :style="{ width: item.pct + '%' }" />
      </div>
      <div class="bar-value money">{{ item.value | money }}</div>
    </div>
    <div v-if="!items.length" class="muted">No data</div>
  </div>
</template>

<script>
// Minimal horizontal bar chart; avoids pulling in a charting library.
export default {
  name: 'BarChart',
  props: {
    items: { type: Array, default: () => [] },
    ariaLabel: { type: String, default: 'Bar chart' }
  },
  computed: {
    normalized () {
      const max = Math.max(1, ...this.items.map(i => Number(i.value) || 0))
      return this.items.map(i => ({ label: i.label, value: i.value, pct: Math.round((Number(i.value) || 0) / max * 100) }))
    }
  }
}
</script>

<style scoped>
.bar-row {
  display: flex;
  align-items: center;
  margin: 8px 0;
  font-size: 13px;
}
.bar-label {
  width: 110px;
}
.bar-track {
  flex: 1;
  background: #ebeef5;
  height: 14px;
  border-radius: 7px;
  overflow: hidden;
  margin: 0 12px;
}
.bar-fill {
  height: 100%;
  background: #409EFF;
}
.bar-value {
  width: 110px;
  text-align: right;
}
</style>
