<template>
  <div class="page">
    <page-header title="Timesheets" :subtitle="subtitle">
      <el-button type="primary" icon="el-icon-plus" @click="$router.push({ name: 'timesheet-new' })">New timesheet</el-button>
    </page-header>

    <el-tabs v-model="status" @tab-click="fetch">
      <el-tab-pane v-for="s in statuses" :key="s.value" :label="s.label" :name="s.value" />
    </el-tabs>

    <el-table v-loading="loading" :data="pagedRows" border stripe empty-text="No timesheets">
      <el-table-column v-if="!isEmployee" label="Employee" min-width="170">
        <template slot-scope="{ row }">
          {{ row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : '#' + row.employeeId }}
        </template>
      </el-table-column>
      <el-table-column label="Week" min-width="200">
        <template slot-scope="{ row }">{{ row.weekStart | date }} - {{ weekEnd(row.weekStart) | date }}</template>
      </el-table-column>
      <el-table-column label="Hours" width="90" align="right">
        <template slot-scope="{ row }">{{ hours(row) }}</template>
      </el-table-column>
      <el-table-column label="Overtime" width="100" align="right">
        <template slot-scope="{ row }">{{ overtime(row) }}</template>
      </el-table-column>
      <el-table-column label="Status" width="120">
        <template slot-scope="{ row }">
          <status-tag :status="row.status" />
          <el-tooltip v-if="row.rejectReason" :content="row.rejectReason" placement="top">
            <i class="el-icon-info muted" />
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="Submitted" width="170">
        <template slot-scope="{ row }">{{ row.submittedAt | datetime }}</template>
      </el-table-column>
      <el-table-column label="Actions" width="250" fixed="right">
        <template slot-scope="{ row }">
          <el-button size="mini" @click="open(row)">{{ isEditable(row) ? 'Edit' : 'View' }}</el-button>
          <template v-if="canReview(row)">
            <el-button size="mini" type="success" :loading="busyId === row.id" @click="approve(row)">Approve</el-button>
            <el-button size="mini" type="danger" plain @click="openReject(row)">Reject</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-bar">
      <el-pagination
        layout="total, prev, pager, next"
        :total="rows.length"
        :current-page.sync="page"
        :page-size="pageSize"
      />
    </div>

    <reject-dialog :visible="rejectTarget !== null" :saving="busyId !== null" @close="rejectTarget = null" @confirm="reject" />
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import roleMixin from '@/mixins/roleMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { addDays } from '@/utils/date'
import { weekHours, splitWeek } from '@/utils/payroll'
import EventBus from '@/utils/eventBus'

export default {
  name: 'TimesheetList',
  components: { PageHeader, StatusTag, RejectDialog },
  mixins: [roleMixin, notifyMixin],
  data () {
    return {
      loading: false,
      rows: [],
      status: this.$route.query.status || (this.$store.getters['auth/isEmployee'] ? 'all' : 'Submitted'),
      statuses: [
        { value: 'all', label: 'All' },
        { value: 'Draft', label: 'Draft' },
        { value: 'Submitted', label: 'Submitted' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Rejected', label: 'Rejected' }
      ],
      page: 1,
      pageSize: 10,
      busyId: null,
      rejectTarget: null
    }
  },
  computed: {
    subtitle () {
      if (this.isEmployee) return 'Your weekly timesheets'
      if (this.isManager) return 'Timesheets of your department'
      return 'All timesheets'
    },
    pagedRows () {
      const start = (this.page - 1) * this.pageSize
      return this.rows.slice(start, start + this.pageSize)
    }
  },
  created () {
    this.fetch()
    EventBus.$on('timesheet-changed', this.fetch)
  },
  beforeDestroy () {
    EventBus.$off('timesheet-changed', this.fetch)
  },
  methods: {
    async fetch () {
      this.loading = true
      try {
        const status = this.status === 'all' ? undefined : this.status
        this.rows = await this.$store.dispatch('timesheets/fetchVisible', { status })
        this.page = 1
      } catch (err) {
        this.notifyError(err, 'Could not load timesheets')
      } finally {
        this.loading = false
      }
    },
    weekEnd (weekStart) {
      return addDays(weekStart, 6)
    },
    hours (row) {
      return weekHours(row)
    },
    overtime (row) {
      return splitWeek(weekHours(row)).overtime
    },
    isOwn (row) {
      return this.currentUser && row.employeeId === this.currentUser.employeeId
    },
    isEditable (row) {
      return (row.status === 'Draft' || row.status === 'Rejected') && (this.isOwn(row) || this.isAdmin)
    },
    canReview (row) {
      return row.status === 'Submitted' && this.can('timesheets.review') && !this.isOwn(row)
    },
    open (row) {
      this.$router.push({ name: 'timesheet-edit', params: { id: row.id } })
    },
    async approve (row) {
      this.busyId = row.id
      try {
        await this.$store.dispatch('timesheets/review', { timesheet: row, approve: true })
        this.notifySuccess('Timesheet approved')
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.busyId = null
      }
    },
    openReject (row) {
      this.rejectTarget = row
    },
    async reject (reason) {
      const row = this.rejectTarget
      this.busyId = row.id
      try {
        await this.$store.dispatch('timesheets/review', { timesheet: row, approve: false, reason })
        this.rejectTarget = null
        this.notifySuccess('Timesheet rejected')
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.busyId = null
      }
    }
  }
}
</script>
