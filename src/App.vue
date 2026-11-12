<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script>
import EventBus from '@/utils/eventBus'

export default {
  name: 'App',
  created () {
    EventBus.$on('session-expired', this.onSessionExpired)
  },
  beforeDestroy () {
    EventBus.$off('session-expired', this.onSessionExpired)
  },
  methods: {
    onSessionExpired () {
      this.$store.commit('auth/CLEAR_SESSION')
      if (this.$route.name !== 'login') {
        this.$message.warning('Your session has expired, please sign in again.')
        this.$router.push({ name: 'login', query: { redirect: this.$route.fullPath } })
      }
    }
  }
}
</script>
