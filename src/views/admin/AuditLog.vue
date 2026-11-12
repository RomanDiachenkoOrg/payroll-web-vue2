<template>
  <div class="page">
    <page-header title="Audit log" :subtitle="`${total} entries`" />

    <div class="toolbar">
      <el-input v-model="filters.user" placeholder="User email" clearable aria-label="Filter by user" @change="apply" />
      <el-select v-model="filters.entity" placeholder="Any entity" clearable aria-label="Filter by entity" @change="apply">
        <el-option v-for="e in entities" :key="e" :label="e" :value="e" />
      </el-select>
      <el-select v-model="filters.action" placeholder="Any action" clearable aria-label="Filter by action" @change="apply">
        <el-option v-for="a in actions" :key="a" :label="a" :value="a" />
      </el-select>
      <el-date-picker
        v-model="filters.range"
        type="daterange"
        value-format="yyyy-MM-dd"
        start-placeholder="From"
        end-placeholder="To"
        aria-label="Date range"
        @change="apply"
      />
    </div>

    <el-table v-loading="loading" :data="rows" border stripe size="small" @sort-change="onSortChange">
      <el-table-column prop="timestamp" label="Time" width="170" sortable="custom">
        <template slot-scope="{ row }">{{ row.timestamp | datetime }}</template>
      </el-table-column>
      <el-table-column prop="user" label="User" min-width="170" />
      <el-table-column prop="action" label="Action" width="110">
        <template slot-scope="{ row }"><el-tag size="mini" type="info">{{ row.action }}</el-tag></template>
      </el-table-column>
      <el-table-column label="Entity" width="150">
        <template slot-scope="{ row }">{{ row.entity }}<span v-if="row.entityId" class="muted"> #{{ row.entityId }}</span></template>
      </el-table-column>
      <el-table-column prop="details" label="Details" min-width="260" />
    </el-table>

    <div class="pagination-bar">
      <el-pagination
        background
        layout="total, sizes, prev, pager, next"
        :total="total"
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="[20, 50, 100]"
        @current-change="onPageChange"
        @size-change="onPageSizeChange"
      />
    </div>
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import paginationMixin from '@/mixins/paginationMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { auditLogsApi } from '@/api'
import { addDays } from '@/utils/date'

export default {
  name: 'AuditLog',
  components: { PageHeader },
  mixins: [paginationMixin, notifyMixin],
  data () {
    return {
      loading: false,
      rows: [],
      filters: { user: '', entity: null, action: null, range: null },
      entities: ['auth', 'employees', 'departments', 'salaryHistory', 'timesheets', 'payRuns', 'settings', 'users'],
      actions: ['login', 'create', 'update', 'delete', 'deactivate', 'raise', 'approve', 'reject', 'calculate', 'paid']
    }
  },
  created () {
    this.pageSize = 20
    this.sortProp = 'timestamp'
    this.sortOrder = 'descending'
    this.fetch()
  },
  methods: {
    async fetch () {
      this.loading = true
      const params = Object.assign({}, this.pagingParams)
      if (this.filters.user) params.user_like = this.filters.user.trim()
      if (this.filters.entity) params.entity = this.filters.entity
      if (this.filters.action) params.action = this.filters.action
      if (this.filters.range) {
        params.timestamp_gte = this.filters.range[0]
        params.timestamp_lte = addDays(this.filters.range[1], 1)
      }
      try {
        const { items, total } = await auditLogsApi.page(params)
        this.rows = items
        this.total = total
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.loading = false
      }
    },
    apply () {
      this.resetPage()
      this.fetch()
    }
  }
}
</script>
