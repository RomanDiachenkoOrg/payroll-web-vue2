<template>
  <div class="page-header">
    <div>
      <el-button v-if="back" type="text" icon="el-icon-back" class="no-print" @click="goBack">Back</el-button>
      <h1>{{ title }}</h1>
      <div v-if="subtitle" class="muted">{{ subtitle }}</div>
    </div>
    <div class="actions no-print">
      <slot />
    </div>
  </div>
</template>

<script>
export default {
  name: 'PageHeader',
  props: {
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    back: { type: [Boolean, Object, String], default: false }
  },
  methods: {
    goBack () {
      if (typeof this.back === 'boolean') this.$router.back()
      else this.$router.push(this.back)
    }
  }
}
</script>

<style scoped>
.actions {
  display: flex;
  gap: 8px;
}
</style>
