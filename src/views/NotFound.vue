<template>
  <div class="not-found">
    <el-result icon="info" title="404" sub-title="The page you are looking for does not exist.">
      <template slot="extra">
        <el-button type="primary" @click="$router.push('/')">Back to home</el-button>
      </template>
    </el-result>
  </div>
</template>

<script>
export default {
  name: 'NotFound'
}
</script>

<style scoped>
.not-found {
  padding-top: 80px;
}
</style>
