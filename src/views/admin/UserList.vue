<template>
  <div class="page">
    <page-header title="Users" subtitle="Application accounts and roles" />

    <div class="toolbar">
      <el-input v-model="search" placeholder="Search by name or email" prefix-icon="el-icon-search" clearable aria-label="Search users" />
      <el-select v-model="roleFilter" placeholder="All roles" clearable aria-label="Role filter">
        <el-option v-for="r in roles" :key="r" :label="r" :value="r" />
      </el-select>
    </div>

    <el-table v-loading="loading" :data="filtered" border stripe>
      <el-table-column prop="name" label="Name" min-width="160" />
      <el-table-column prop="email" label="Email" min-width="200" />
      <el-table-column label="Role" width="160">
        <template slot-scope="{ row }">
          <el-select :value="row.role" size="mini" :disabled="row.id === currentUser.id" :aria-label="`Role of ${row.name}`" @change="role => changeRole(row, role)">
            <el-option v-for="r in roles" :key="r" :label="r" :value="r" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="Department" width="130">
        <template slot-scope="{ row }">{{ departmentName(row.departmentId) }}</template>
      </el-table-column>
      <el-table-column label="Last sign-in" width="170">
        <template slot-scope="{ row }">{{ row.lastLoginAt | datetime }}</template>
      </el-table-column>
      <el-table-column label="Active" width="90" align="center">
        <template slot-scope="{ row }">
          <el-switch :value="row.active" :disabled="row.id === currentUser.id" :aria-label="`Active ${row.name}`" @change="v => toggleActive(row, v)" />
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import roleMixin from '@/mixins/roleMixin'
import departmentsMixin from '@/mixins/departmentsMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { usersApi, auditHeaders } from '@/api'

export default {
  name: 'UserList',
  components: { PageHeader },
  mixins: [roleMixin, departmentsMixin, notifyMixin],
  data () {
    return {
      loading: false,
      users: [],
      search: '',
      roleFilter: null,
      roles: ['Admin', 'Manager', 'Employee']
    }
  },
  computed: {
    filtered () {
      const q = this.search.trim().toLowerCase()
      return this.users.filter(u =>
        (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) &&
        (!this.roleFilter || u.role === this.roleFilter))
    }
  },
  created () {
    this.load()
  },
  methods: {
    async load () {
      this.loading = true
      try {
        this.users = await usersApi.list({ _sort: 'name' })
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.loading = false
      }
    },
    replace (updated) {
      const i = this.users.findIndex(u => u.id === updated.id)
      if (i >= 0) this.users.splice(i, 1, updated)
    },
    async changeRole (user, role) {
      if (!(await this.confirmAction(`Change role of ${user.name} to ${role}?`, 'Change role'))) return
      try {
        this.replace(await usersApi.patch(user.id, { role }, auditHeaders('update', `Role of ${user.email} set to ${role}`)))
        this.notifySuccess('Role updated')
      } catch (err) {
        this.notifyError(err)
      }
    },
    async toggleActive (user, active) {
      try {
        this.replace(await usersApi.patch(user.id, { active }, auditHeaders('update', `${active ? 'Enabled' : 'Disabled'} user ${user.email}`)))
      } catch (err) {
        this.notifyError(err)
      }
    }
  }
}
</script>
