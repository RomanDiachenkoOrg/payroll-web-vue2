<template>
  <div class="page">
    <page-header title="Reports" subtitle="Payroll cost by department">
      <el-button icon="el-icon-download" :disabled="!rows.length" @click="exportCsv">Export CSV</el-button>
    </page-header>

    <div class="toolbar">
      <el-date-picker
        v-model="range"
        type="monthrange"
        value-format="yyyy-MM"
        range-separator="to"
        start-placeholder="From month"
        end-placeholder="To month"
        aria-label="Report period"
        @change="load"
      />
      <el-checkbox v-model="includeUnapproved" @change="load">Include calculated (not yet approved) runs</el-checkbox>
    </div>

    <el-alert v-if="runs.length" type="info" :closable="false" class="runs-info"
      :title="`Pay runs included: ${runs.map(r => r.name).join(', ')}`" />

    <el-table v-loading="loading" :data="rows" border show-summary :summary-method="summary" empty-text="No payroll data for this period">
      <el-table-column prop="department" label="Department" min-width="140" />
      <el-table-column prop="employees" label="Employees" width="110" align="right" />
      <el-table-column v-for="c in columns" :key="c.prop" :label="c.label" align="right" min-width="120">
        <template slot-scope="{ row }"><span class="money">{{ row[c.prop] | money }}</span></template>
      </el-table-column>
      <el-table-column label="Share" width="90" align="right">
        <template slot-scope="{ row }">{{ share(row) }}</template>
      </el-table-column>
    </el-table>

    <el-card v-if="rows.length" shadow="never" class="mt-16">
      <div slot="header">Employer cost by department</div>
      <bar-chart :items="rows.map(r => ({ label: r.department, value: r.employerCost }))" aria-label="Employer cost by department" />
    </el-card>
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import BarChart from '@/components/BarChart.vue'
import departmentsMixin from '@/mixins/departmentsMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { payRunsApi, payslipsApi } from '@/api'
import { round2 } from '@/utils/payroll'
import { monthRange } from '@/utils/date'
import { formatMoney } from '@/utils/money'
import { toCsv, downloadCsv } from '@/utils/csv'

const COLUMNS = [
  { prop: 'gross', label: 'Gross' },
  { prop: 'tax', label: 'Income tax' },
  { prop: 'social', label: 'Social' },
  { prop: 'pension', label: 'Pension' },
  { prop: 'otherDeductions', label: 'Other deductions' },
  { prop: 'net', label: 'Net' },
  { prop: 'employerCost', label: 'Employer cost' }
]

export default {
  name: 'Reports',
  components: { PageHeader, BarChart },
  mixins: [departmentsMixin, notifyMixin],
  data () {
    const now = new Date()
    const y = now.getFullYear()
    return {
      loading: false,
      range: [`${y}-01`, `${y}-${String(now.getMonth() + 1).padStart(2, '0')}`],
      includeUnapproved: false,
      runs: [],
      rows: [],
      columns: COLUMNS
    }
  },
  computed: {
    totals () {
      const t = { employees: 0 }
      COLUMNS.forEach(c => { t[c.prop] = round2(this.rows.reduce((s, r) => s + r[c.prop], 0)) })
      t.employees = this.rows.reduce((s, r) => s + r.employees, 0)
      return t
    }
  },
  created () {
    this.load()
  },
  methods: {
    async load () {
      if (!this.range || this.range.length !== 2) {
        this.rows = []
        this.runs = []
        return
      }
      this.loading = true
      try {
        const from = monthRange(...this.range[0].split('-').map(Number)).start
        const to = monthRange(...this.range[1].split('-').map(Number)).end
        const statuses = this.includeUnapproved ? ['Calculated', 'Approved', 'Paid'] : ['Approved', 'Paid']
        const allRuns = await payRunsApi.list({ periodStart_gte: from, periodEnd_lte: to, _sort: 'periodStart' })
        this.runs = allRuns.filter(r => statuses.includes(r.status))
        const slipLists = await Promise.all(this.runs.map(r => payslipsApi.list({ payRunId: r.id })))
        this.rows = this.aggregate([].concat(...slipLists))
      } catch (err) {
        this.notifyError(err, 'Could not load report')
      } finally {
        this.loading = false
      }
    },
    aggregate (slips) {
      const byDept = {}
      slips.forEach(p => {
        const row = byDept[p.departmentId] || (byDept[p.departmentId] = {
          departmentId: p.departmentId,
          department: this.departmentName(p.departmentId),
          employeeIds: new Set(),
          gross: 0, tax: 0, social: 0, pension: 0, otherDeductions: 0, net: 0, employerCost: 0
        })
        row.employeeIds.add(p.employeeId)
        row.gross += p.gross
        row.tax += p.tax
        row.social += p.social
        row.pension += p.pension
        row.otherDeductions += p.otherDeductions
        row.net += p.net
        // employer matches the social contribution
        row.employerCost += p.gross + p.social
      })
      return Object.values(byDept).map(r => {
        const out = { departmentId: r.departmentId, department: r.department, employees: r.employeeIds.size }
        COLUMNS.forEach(c => { out[c.prop] = round2(r[c.prop]) })
        return out
      }).sort((a, b) => b.employerCost - a.employerCost)
    },
    share (row) {
      if (!this.totals.employerCost) return '-'
      return `${(row.employerCost / this.totals.employerCost * 100).toFixed(1)}%`
    },
    summary ({ columns }) {
      return columns.map((col, i) => {
        if (i === 0) return 'Total'
        if (i === 1) return this.totals.employees
        const c = COLUMNS[i - 2]
        return c ? formatMoney(this.totals[c.prop]) : ''
      })
    },
    exportCsv () {
      const columns = [
        { key: 'department', label: 'Department' },
        { key: 'employees', label: 'Employees' },
        { key: 'gross', label: 'Gross' },
        { key: 'tax', label: 'Income tax' },
        { key: 'social', label: 'Social' },
        { key: 'otherDeductions', label: 'Other deductions' },
        { key: 'net', label: 'Net' },
        { key: 'employerCost', label: 'Employer cost' }
      ]
      const rows = this.rows.concat([Object.assign({ department: 'Total' }, this.totals)])
      downloadCsv(`payroll-cost-${this.range[0]}_${this.range[1]}.csv`, toCsv(columns, rows))
    }
  }
}
</script>

<style scoped>
.runs-info {
  margin-bottom: 12px;
}
</style>
