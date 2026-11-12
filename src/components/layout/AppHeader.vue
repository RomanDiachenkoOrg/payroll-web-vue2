<template>
  <el-header class="app-header" height="56px">
    <div class="left">
      <el-button
        type="text"
        :icon="sidebarCollapsed ? 'el-icon-s-unfold' : 'el-icon-s-fold'"
        aria-label="Toggle navigation"
        @click="$store.commit('TOGGLE_SIDEBAR')"
      />
      <el-breadcrumb separator="/">
        <el-breadcrumb-item :to="{ name: 'dashboard' }">Home</el-breadcrumb-item>
        <el-breadcrumb-item v-if="$route.meta.title && $route.name !== 'dashboard'">{{ $route.meta.title }}</el-breadcrumb-item>
      </el-breadcrumb>
    </div>
    <div class="right">
      <el-dropdown trigger="click" @command="onCommand">
        <span class="user-menu" data-test="user-menu">
          <el-avatar size="small" icon="el-icon-user-solid" />
          <span class="user-name">{{ currentUser && currentUser.name }}</span>
          <el-tag size="mini" type="info">{{ role }}</el-tag>
          <i class="el-icon-arrow-down el-icon--right" />
        </span>
        <el-dropdown-menu slot="dropdown">
          <el-dropdown-item command="profile" icon="el-icon-user">My profile</el-dropdown-item>
          <el-dropdown-item command="logout" icon="el-icon-switch-button" divided>Sign out</el-dropdown-item>
        </el-dropdown-menu>
      </el-dropdown>
    </div>
  </el-header>
</template>

<script>
import { mapState } from 'vuex'
import roleMixin from '@/mixins/roleMixin'

export default {
  name: 'AppHeader',
  mixins: [roleMixin],
  computed: {
    ...mapState(['sidebarCollapsed'])
  },
  methods: {
    async onCommand (cmd) {
      if (cmd === 'logout') {
        await this.$store.dispatch('auth/logout')
        this.$router.push({ name: 'login' })
      } else if (cmd === 'profile') {
        this.$router.push({ name: 'my-profile' })
      }
    }
  }
}
</script>

<style scoped>
.app-header {
  background: #fff;
  border-bottom: 1px solid #e6e6e6;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user-menu {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.user-name {
  font-size: 14px;
}
</style>
