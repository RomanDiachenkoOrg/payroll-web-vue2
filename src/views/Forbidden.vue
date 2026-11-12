<template>
  <div class="page">
    <el-result icon="warning" title="Access denied" sub-title="You do not have permission to view this page.">
      <template slot="extra">
        <el-button type="primary" @click="$router.push({ name: 'dashboard' })">Go to dashboard</el-button>
      </template>
    </el-result>
  </div>
</template>

<script>
export default {
  name: 'Forbidden'
}
</script>
