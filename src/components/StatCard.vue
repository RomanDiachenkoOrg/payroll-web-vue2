<template>
  <el-card shadow="hover" class="stat-card">
    <div class="stat-label">{{ label }}</div>
    <div class="stat-value" :data-test="testId">
      <slot>{{ value }}</slot>
    </div>
    <div v-if="hint" class="stat-hint muted">{{ hint }}</div>
  </el-card>
</template>

<script>
export default {
  name: 'StatCard',
  props: {
    label: { type: String, required: true },
    value: { type: [String, Number], default: '' },
    hint: { type: String, default: '' },
    testId: { type: String, default: null }
  }
}
</script>

<style scoped>
.stat-label {
  font-size: 13px;
  color: #909399;
}
.stat-value {
  font-size: 26px;
  font-weight: 600;
  margin: 6px 0;
}
.stat-hint {
  font-size: 12px;
}
</style>
