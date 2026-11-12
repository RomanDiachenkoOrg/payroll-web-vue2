<template>
  <div class="page">
    <page-header title="Employees" :subtitle="`${total} employee(s)`">
      <el-button v-if="can('employees.edit')" type="primary" icon="el-icon-plus" @click="$router.push({ name: 'employee-new' })">
        New employee
      </el-button>
    </page-header>

    <div class="toolbar">
      <el-input
        v-model="filters.q"
        placeholder="Search name, email, position"
        prefix-icon="el-icon-search"
        clearable
        aria-label="Search employees"
        @input="onSearchInput"
      />
      <el-select v-model="filters.departmentId" placeholder="All departments" clearable aria-label="Department filter" @change="applyFilters">
        <el-option v-for="d in departmentOptions" :key="d.value" :label="d.label" :value="d.value" />
      </el-select>
      <el-select v-model="filters.status" placeholder="Any status" clearable aria-label="Status filter" @change="applyFilters">
        <el-option label="Active" value="Active" />
        <el-option label="Inactive" value="Inactive" />
      </el-select>
      <el-select v-model="filters.payType" placeholder="Any pay type" clearable aria-label="Pay type filter" @change="applyFilters">
        <el-option label="Salaried" value="Salaried" />
        <el-option label="Hourly" value="Hourly" />
      </el-select>
    </div>

    <el-table
      v-loading="loading"
      :data="rows"
      border
      stripe
      class="employees-table"
      @sort-change="onSortChange"
      @row-dblclick="row => openDetail(row)"
    >
      <el-table-column prop="employeeNo" label="No." width="90" sortable="custom" />
      <el-table-column prop="lastName" label="Name" min-width="170" sortable="custom">
        <template slot-scope="{ row }">
          <router-link :to="{ name: 'employee-detail', params: { id: row.id } }">{{ row.firstName }} {{ row.lastName }}</router-link>
        </template>
      </el-table-column>
      <el-table-column prop="email" label="Email" min-width="200" />
      <el-table-column label="Department" min-width="120">
        <template slot-scope="{ row }">{{ departmentName(row.departmentId) }}</template>
      </el-table-column>
      <el-table-column prop="position" label="Position" min-width="170" />
      <el-table-column prop="payType" label="Pay type" width="100" />
      <el-table-column prop="hireDate" label="Hire date" width="120" sortable="custom">
        <template slot-scope="{ row }">{{ row.hireDate | date }}</template>
      </el-table-column>
      <el-table-column prop="status" label="Status" width="100">
        <template slot-scope="{ row }"><status-tag :status="row.status" /></template>
      </el-table-column>
      <el-table-column v-if="can('employees.edit')" label="Actions" width="170" fixed="right">
        <template slot-scope="{ row }">
          <el-button size="mini" icon="el-icon-edit" @click="$router.push({ name: 'employee-edit', params: { id: row.id } })">Edit</el-button>
          <el-button
            size="mini"
            type="danger"
            plain
            :disabled="row.status !== 'Active'"
            @click="deactivate(row)"
          >
            Deactivate
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-bar">
      <el-pagination
        background
        layout="total, sizes, prev, pager, next"
        :total="total"
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        @current-change="onPageChange"
        @size-change="onPageSizeChange"
      />
    </div>
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import paginationMixin from '@/mixins/paginationMixin'
import departmentsMixin from '@/mixins/departmentsMixin'
import roleMixin from '@/mixins/roleMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { employeesApi } from '@/api'
import EventBus from '@/utils/eventBus'

export default {
  name: 'EmployeeList',
  components: { PageHeader, StatusTag },
  mixins: [paginationMixin, departmentsMixin, roleMixin, notifyMixin],
  data () {
    return {
      loading: false,
      rows: [],
      filters: {
        q: this.$route.query.q || '',
        departmentId: this.$route.query.departmentId ? Number(this.$route.query.departmentId) : null,
        status: this.$route.query.status || 'Active',
        payType: null
      },
      searchTimer: null
    }
  },
  created () {
    this.sortProp = 'lastName'
    this.sortOrder = 'ascending'
    this.fetch()
    EventBus.$on('employee-saved', this.fetch)
  },
  beforeDestroy () {
    EventBus.$off('employee-saved', this.fetch)
    clearTimeout(this.searchTimer)
  },
  methods: {
    async fetch () {
      this.loading = true
      const params = Object.assign({}, this.pagingParams)
      if (this.filters.q) params.q = this.filters.q.trim()
      if (this.filters.departmentId) params.departmentId = this.filters.departmentId
      if (this.filters.status) params.status = this.filters.status
      if (this.filters.payType) params.payType = this.filters.payType
      try {
        const { items, total } = await employeesApi.page(params)
        this.rows = items
        this.total = total
      } catch (err) {
        this.notifyError(err, 'Could not load employees')
      } finally {
        this.loading = false
      }
    },
    onSearchInput () {
      clearTimeout(this.searchTimer)
      this.searchTimer = setTimeout(this.applyFilters, 300)
    },
    applyFilters () {
      this.resetPage()
      this.fetch()
    },
    openDetail (row) {
      this.$router.push({ name: 'employee-detail', params: { id: row.id } })
    },
    async deactivate (row) {
      const ok = await this.confirmAction(
        `Deactivate ${row.firstName} ${row.lastName}? They will be excluded from future pay runs.`,
        'Deactivate employee',
        'Deactivate'
      )
      if (!ok) return
      try {
        await employeesApi.deactivate(row)
        this.notifySuccess('Employee deactivated')
        this.fetch()
      } catch (err) {
        this.notifyError(err)
      }
    }
  }
}
</script>
