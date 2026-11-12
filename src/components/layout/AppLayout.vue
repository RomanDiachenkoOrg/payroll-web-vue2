<template>
  <el-container class="app-layout">
    <app-sidebar :collapsed="sidebarCollapsed" />
    <el-container>
      <app-header />
      <el-main class="app-main">
        <router-view :key="$route.fullPath" />
      </el-main>
    </el-container>
  </el-container>
</template>

<script>
import { mapState } from 'vuex'
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'

export default {
  name: 'AppLayout',
  components: { AppSidebar, AppHeader },
  computed: {
    ...mapState(['sidebarCollapsed'])
  },
  created () {
    this.$store.dispatch('settings/fetch').catch(() => {})
    if (this.$store.getters['auth/can']('timesheets.review')) {
      this.$store.dispatch('timesheets/refreshPending').catch(() => {})
    }
  }
}
</script>

<style scoped>
.app-layout {
  height: 100%;
}
.app-main {
  padding: 0;
  overflow-y: auto;
}
</style>
