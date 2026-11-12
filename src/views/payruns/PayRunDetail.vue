<template>
  <div v-loading="loading" class="page">
    <template v-if="run">
      <page-header :title="`Pay run - ${run.name}`" :subtitle="`${formatDate(run.periodStart)} - ${formatDate(run.periodEnd)}, pay date ${formatDate(run.payDate)}`" :back="{ name: 'payruns' }">
        <el-button v-if="canCalculate" type="primary" icon="el-icon-cpu" :loading="busy === 'calculate'" @click="calculate">
          {{ run.status === 'Draft' ? 'Calculate' : 'Recalculate' }}
        </el-button>
        <el-button v-if="run.status === 'Calculated'" type="success" icon="el-icon-check" :loading="busy === 'Approved'" @click="move('Approved')">Approve</el-button>
        <el-button v-if="run.status === 'Approved'" type="warning" icon="el-icon-wallet" :loading="busy === 'Paid'" @click="move('Paid')">Mark as paid</el-button>
        <el-button v-if="run.status === 'Draft'" type="danger" plain icon="el-icon-delete" @click="remove">Delete</el-button>
        <el-button icon="el-icon-download" :disabled="!lines.length" @click="exportCsv">Export CSV</el-button>
      </page-header>

      <el-steps :active="stepIndex" finish-status="success" simple class="steps">
        <el-step title="Draft" />
        <el-step title="Calculated" />
        <el-step title="Approved" />
        <el-step title="Paid" />
      </el-steps>

      <el-alert
        v-if="run.status === 'Paid'"
        type="info"
        show-icon
        :closable="false"
        :title="`This pay run was paid on ${formatDate(run.paidAt)} and is locked.`"
        class="mt-16"
      />

      <el-row :gutter="16" class="mt-16">
        <el-col :sm="8" :lg="4"><stat-card label="Employees" :value="lines.length" /></el-col>
        <el-col :sm="8" :lg="4"><stat-card label="Gross" :value="totals.gross | money" /></el-col>
        <el-col :sm="8" :lg="4"><stat-card label="Tax" :value="totals.tax | money" /></el-col>
        <el-col :sm="8" :lg="4"><stat-card label="Social" :value="totals.social | money" /></el-col>
        <el-col :sm="8" :lg="4"><stat-card label="Pension + other" :value="(totals.pension + totals.otherDeductions) | money" /></el-col>
        <el-col :sm="8" :lg="4"><stat-card label="Net" :value="totals.net | money" test-id="run-net-total" /></el-col>
      </el-row>

      <el-card shadow="never" class="mt-16">
        <div slot="header" class="card-header">
          <span>Payslip lines</span>
          <el-input v-model="search" size="mini" placeholder="Filter by name" clearable class="line-filter" aria-label="Filter lines" />
        </div>
        <el-table :data="filteredLines" size="small" border show-summary :summary-method="summary" empty-text="Not calculated yet">
          <el-table-column prop="employeeNo" label="No." width="80" />
          <el-table-column prop="employeeName" label="Employee" min-width="150" sortable />
          <el-table-column label="Department" min-width="110">
            <template slot-scope="{ row }">{{ departmentName(row.departmentId) }}</template>
          </el-table-column>
          <el-table-column label="Hours" width="90" align="right">
            <template slot-scope="{ row }">{{ row.payType === 'Hourly' ? row.regularHours + (row.overtimeHours ? ` + ${row.overtimeHours}` : '') : '-' }}</template>
          </el-table-column>
          <el-table-column v-for="c in moneyColumns" :key="c.prop" :prop="c.prop" :label="c.label" align="right" min-width="105">
            <template slot-scope="{ row }"><span class="money">{{ row[c.prop] | money }}</span></template>
          </el-table-column>
          <el-table-column width="70">
            <template slot-scope="{ row }">
              <router-link :to="{ name: 'payslip', params: { id: row.id } }">View</router-link>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>
    <el-empty v-else-if="!loading" description="Pay run not found" />
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import StatCard from '@/components/StatCard.vue'
import departmentsMixin from '@/mixins/departmentsMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { payRunsApi, payslipsApi } from '@/api'
import { STATUS_FLOW } from '@/store/modules/payRuns'
import { sumPayslips } from '@/utils/payroll'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'
import { toCsv, downloadCsv } from '@/utils/csv'

const MONEY_COLUMNS = [
  { prop: 'gross', label: 'Gross' },
  { prop: 'tax', label: 'Tax' },
  { prop: 'social', label: 'Social' },
  { prop: 'pension', label: 'Pension' },
  { prop: 'otherDeductions', label: 'Other' },
  { prop: 'net', label: 'Net' }
]

export default {
  name: 'PayRunDetail',
  components: { PageHeader, StatCard },
  mixins: [departmentsMixin, notifyMixin],
  props: {
    id: { type: [String, Number], required: true }
  },
  data () {
    return {
      loading: false,
      busy: null,
      run: null,
      lines: [],
      search: '',
      moneyColumns: MONEY_COLUMNS
    }
  },
  computed: {
    stepIndex () {
      return this.run ? STATUS_FLOW.indexOf(this.run.status) + (this.run.status === 'Paid' ? 1 : 0) : 0
    },
    canCalculate () {
      return this.run && ['Draft', 'Calculated'].includes(this.run.status)
    },
    totals () {
      return sumPayslips(this.lines)
    },
    filteredLines () {
      const q = this.search.trim().toLowerCase()
      return q ? this.lines.filter(l => l.employeeName.toLowerCase().includes(q)) : this.lines
    }
  },
  created () {
    this.load()
  },
  methods: {
    formatDate,
    async load () {
      this.loading = true
      try {
        const [run, lines] = await Promise.all([
          payRunsApi.get(this.id),
          payslipsApi.list({ payRunId: this.id, _sort: 'employeeName' })
        ])
        this.run = run
        this.lines = lines
      } catch (err) {
        if (!(err.response && err.response.status === 404)) this.notifyError(err)
      } finally {
        this.loading = false
      }
    },
    async calculate () {
      this.busy = 'calculate'
      try {
        const { run, payslips } = await this.$store.dispatch('payRuns/calculate', this.run)
        this.run = run
        this.lines = payslips.slice().sort((a, b) => a.employeeName.localeCompare(b.employeeName))
        this.notifySuccess(`Calculated ${payslips.length} payslips`)
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.busy = null
      }
    },
    async move (to) {
      const message = to === 'Paid'
        ? 'Mark this pay run as paid? It will be locked and cannot be changed afterwards.'
        : `Approve ${this.lines.length} payslips with a net total of ${formatMoney(this.totals.net)}?`
      if (!(await this.confirmAction(message, to === 'Paid' ? 'Mark as paid' : 'Approve pay run'))) return
      this.busy = to
      try {
        this.run = await this.$store.dispatch('payRuns/transition', { run: this.run, to })
        this.notifySuccess(`Pay run ${to.toLowerCase()}`)
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.busy = null
      }
    },
    async remove () {
      if (!(await this.confirmAction(`Delete draft pay run ${this.run.name}?`, 'Delete pay run', 'Delete'))) return
      try {
        await this.$store.dispatch('payRuns/remove', this.run)
        this.notifySuccess('Pay run deleted')
        this.$router.push({ name: 'payruns' })
      } catch (err) {
        this.notifyError(err)
      }
    },
    summary ({ columns }) {
      return columns.map((col, i) => {
        if (i === 0) return 'Total'
        const c = MONEY_COLUMNS.find(m => m.prop === col.property)
        return c ? formatMoney(this.totals[c.prop]) : ''
      })
    },
    exportCsv () {
      const columns = [
        { key: 'employeeNo', label: 'Employee No' },
        { key: 'employeeName', label: 'Employee' },
        { key: 'department', label: 'Department', value: r => this.departmentName(r.departmentId) },
        { key: 'payType', label: 'Pay type' },
        { key: 'regularHours', label: 'Regular hours' },
        { key: 'overtimeHours', label: 'Overtime hours' }
      ].concat(MONEY_COLUMNS.map(c => ({ key: c.prop, label: c.label })))
      downloadCsv(`payrun-${this.run.periodStart.slice(0, 7)}.csv`, toCsv(columns, this.lines))
    }
  }
}
</script>

<style scoped>
.steps {
  margin-top: 4px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.line-filter {
  width: 200px;
}
</style>
