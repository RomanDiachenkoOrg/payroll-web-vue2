<template>
  <el-aside :width="collapsed ? '64px' : '220px'" class="app-sidebar">
    <div class="brand">
      <span class="logo">$</span>
      <span v-if="!collapsed" class="brand-name">Acme Payroll</span>
    </div>
    <el-menu
      :default-active="activeMenu"
      :collapse="collapsed"
      background-color="#1f2d3d"
      text-color="#bfcbd9"
      active-text-color="#409EFF"
      router
    >
      <el-menu-item
        v-for="item in visibleItems"
        :key="item.index"
        :index="item.index"
        :data-menu="item.name"
      >
        <i :class="item.icon" />
        <span slot="title">{{ item.label }}</span>
        <el-badge
          v-if="item.name === 'timesheets' && pendingCount > 0 && !collapsed"
          :value="pendingCount"
          class="menu-badge"
        />
      </el-menu-item>
    </el-menu>
  </el-aside>
</template>

<script>
import { mapState } from 'vuex'
import roleMixin from '@/mixins/roleMixin'

export const MENU = [
  { name: 'dashboard', index: '/dashboard', label: 'Dashboard', icon: 'el-icon-s-home', permission: 'dashboard.view' },
  { name: 'me', index: '/me', label: 'My profile', icon: 'el-icon-user', roles: ['Employee'] },
  { name: 'employees', index: '/employees', label: 'Employees', icon: 'el-icon-user-solid', permission: 'employees.view' },
  { name: 'timesheets', index: '/timesheets', label: 'Timesheets', icon: 'el-icon-time', permission: 'timesheets.view' },
  { name: 'payruns', index: '/payruns', label: 'Pay runs', icon: 'el-icon-money', permission: 'payruns.view' },
  { name: 'payslips', index: '/payslips', label: 'My payslips', icon: 'el-icon-tickets', permission: 'payslips.own' },
  { name: 'departments', index: '/departments', label: 'Departments', icon: 'el-icon-office-building', permission: 'departments.view' },
  { name: 'reports', index: '/reports', label: 'Reports', icon: 'el-icon-data-analysis', permission: 'reports.view' },
  { name: 'settings', index: '/admin/settings', label: 'Settings', icon: 'el-icon-setting', permission: 'admin.view' },
  { name: 'users', index: '/admin/users', label: 'Users', icon: 'el-icon-s-custom', permission: 'admin.view' },
  { name: 'audit', index: '/admin/audit', label: 'Audit log', icon: 'el-icon-document', permission: 'admin.view' }
]

export default {
  name: 'AppSidebar',
  mixins: [roleMixin],
  props: {
    collapsed: { type: Boolean, default: false }
  },
  computed: {
    ...mapState('timesheets', ['pendingCount']),
    visibleItems () {
      return MENU.filter(item => {
        if (item.roles) return item.roles.includes(this.role)
        return this.can(item.permission)
      })
    },
    activeMenu () {
      const match = MENU
        .filter(m => this.$route.path.startsWith(m.index))
        .sort((a, b) => b.index.length - a.index.length)[0]
      return match ? match.index : this.$route.path
    }
  }
}
</script>

<style scoped>
.app-sidebar {
  background: #1f2d3d;
  transition: width 0.2s;
  overflow-x: hidden;
}
.app-sidebar .el-menu {
  border-right: none;
}
.brand {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 18px;
  color: #fff;
  font-weight: 600;
  font-size: 16px;
}
.logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: #409EFF;
  margin-right: 10px;
}
.menu-badge {
  margin-left: 8px;
}
</style>
