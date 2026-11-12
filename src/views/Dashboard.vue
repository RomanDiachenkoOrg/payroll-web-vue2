<template>
  <div v-loading="loading" class="page dashboard">
    <page-header :title="`Welcome back, ${firstName}`" :subtitle="settings.companyName" />

    <el-row :gutter="16">
      <el-col v-if="!isEmployee" :xs="24" :sm="12" :lg="6">
        <stat-card label="Headcount" :value="headcount" hint="Active employees" test-id="stat-headcount" />
      </el-col>
      <el-col v-if="!isEmployee" :xs="24" :sm="12" :lg="6">
        <stat-card
          label="Last payroll (net)"
          :value="lastPaidTotal | money"
          :hint="lastPaid ? lastPaid.name : 'No paid runs yet'"
          test-id="stat-last-payroll"
        />
      </el-col>
      <el-col v-if="isEmployee" :xs="24" :sm="12" :lg="6">
        <stat-card label="Last net pay" :value="(myLastPayslip && myLastPayslip.net) | money" test-id="stat-last-net" />
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <stat-card
          :label="isEmployee ? 'My open timesheets' : 'Pending timesheets'"
          :value="pendingTimesheets"
          :hint="isEmployee ? 'Draft or rejected' : 'Waiting for approval'"
          test-id="stat-pending"
        />
      </el-col>
      <el-col :xs="24" :sm="12" :lg="6">
        <stat-card label="Next pay date" :value="nextPay | date" :hint="`Paid on day ${settings.payDay} of each month`" test-id="stat-next-pay" />
      </el-col>
    </el-row>

    <el-row v-if="!isEmployee" :gutter="16" class="mt-16">
      <el-col :xs="24" :lg="12">
        <el-card shadow="never">
          <div slot="header">Last payroll by department <span v-if="lastPaid" class="muted">- {{ lastPaid.name }}</span></div>
          <bar-chart :items="costByDepartment" aria-label="Net pay by department" />
        </el-card>
      </el-col>
      <el-col :xs="24" :lg="12">
        <el-card shadow="never">
          <div slot="header">Recent pay runs</div>
          <el-table :data="recentRuns" size="small">
            <el-table-column prop="name" label="Period" />
            <el-table-column label="Status" width="120">
              <template slot-scope="{ row }"><status-tag :status="row.status" /></template>
            </el-table-column>
            <el-table-column label="Net total" align="right">
              <template slot-scope="{ row }"><span class="money">{{ row.totalNet | money }}</span></template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-card v-else shadow="never" class="mt-16">
      <div slot="header">Quick links</div>
      <el-button icon="el-icon-time" @click="$router.push({ name: 'timesheet-new' })">New timesheet</el-button>
      <el-button icon="el-icon-tickets" @click="$router.push({ name: 'my-payslips' })">My payslips</el-button>
      <el-button icon="el-icon-user" @click="$router.push({ name: 'my-profile' })">My profile</el-button>
    </el-card>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import PageHeader from '@/components/PageHeader.vue'
import StatCard from '@/components/StatCard.vue'
import StatusTag from '@/components/StatusTag.vue'
import BarChart from '@/components/BarChart.vue'
import roleMixin from '@/mixins/roleMixin'
import departmentsMixin from '@/mixins/departmentsMixin'
import { employeesApi, payslipsApi, payRunsApi } from '@/api'
import { nextPayDate } from '@/utils/date'
import { round2 } from '@/utils/payroll'

export default {
  name: 'Dashboard',
  components: { PageHeader, StatCard, StatusTag, BarChart },
  mixins: [roleMixin, departmentsMixin],
  data () {
    return {
      loading: false,
      headcount: 0,
      runs: [],
      lastPayslips: [],
      myLastPayslip: null,
      myOpenTimesheets: 0
    }
  },
  computed: {
    ...mapState('settings', ['settings']),
    ...mapState('timesheets', ['pendingCount']),
    firstName () {
      return this.currentUser ? this.currentUser.name.split(' ')[0] : ''
    },
    lastPaid () {
      return this.runs.find(r => r.status === 'Paid') || null
    },
    lastPaidTotal () {
      return this.lastPaid ? this.lastPaid.totalNet : null
    },
    recentRuns () {
      return this.runs.slice(0, 5)
    },
    pendingTimesheets () {
      return this.isEmployee ? this.myOpenTimesheets : this.pendingCount
    },
    nextPay () {
      return nextPayDate(this.settings.payDay || 28)
    },
    costByDepartment () {
      const totals = {}
      this.lastPayslips.forEach(p => {
        totals[p.departmentId] = (totals[p.departmentId] || 0) + p.net
      })
      return Object.keys(totals).map(id => ({ label: this.departmentName(id), value: round2(totals[id]) }))
        .sort((a, b) => b.value - a.value)
    }
  },
  created () {
    this.load()
  },
  methods: {
    async load () {
      this.loading = true
      try {
        if (this.isEmployee) {
          await this.loadEmployee()
        } else {
          await this.loadManagement()
        }
      } catch (err) {
        this.$message.error('Could not load dashboard data')
      } finally {
        this.loading = false
      }
    },
    async loadManagement () {
      const [employees, runs] = await Promise.all([
        employeesApi.page({ _page: 1, _limit: 1 }),
        payRunsApi.list({ _sort: 'periodStart', _order: 'desc' })
      ])
      this.headcount = employees.total
      this.runs = runs
      if (this.lastPaid) {
        this.lastPayslips = await payslipsApi.list({ payRunId: this.lastPaid.id })
      }
    },
    async loadEmployee () {
      const employeeId = this.currentUser.employeeId
      const [slips, runs, timesheets] = await Promise.all([
        payslipsApi.list({ employeeId, _sort: 'id', _order: 'desc' }),
        payRunsApi.list({ status: 'Paid' }),
        this.$store.dispatch('timesheets/fetchVisible')
      ])
      const paidIds = runs.map(r => r.id)
      this.myLastPayslip = slips.find(s => paidIds.includes(s.payRunId)) || null
      this.myOpenTimesheets = timesheets.filter(t => t.status === 'Draft' || t.status === 'Rejected').length
    }
  }
}
</script>
