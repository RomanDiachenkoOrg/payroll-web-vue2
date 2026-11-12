<template>
  <div v-loading="loading" class="page payslip-page">
    <template v-if="payslip">
      <page-header title="Payslip" :subtitle="run ? run.name : ''" back>
        <el-button icon="el-icon-printer" @click="print">Print</el-button>
        <el-button icon="el-icon-download" @click="exportCsv">Export CSV</el-button>
      </page-header>

      <el-card shadow="never" class="payslip">
        <div class="payslip-head">
          <div>
            <h2>{{ settings.companyName }}</h2>
            <div class="muted">Payslip for {{ run ? run.name : '' }}</div>
          </div>
          <div class="text-right">
            <div><strong>{{ payslip.employeeName }}</strong></div>
            <div class="muted">{{ payslip.employeeNo }} - {{ departmentName(payslip.departmentId) }}</div>
            <div class="muted" v-if="run">Pay date: {{ run.payDate | date }}</div>
          </div>
        </div>

        <table class="breakdown">
          <tbody>
            <tr class="section"><td colspan="2">Earnings</td></tr>
            <tr v-if="payslip.payType === 'Hourly'">
              <td>Regular hours ({{ payslip.regularHours }} h)</td>
              <td class="money text-right">{{ regularPay | money }}</td>
            </tr>
            <tr v-if="payslip.payType === 'Hourly' && payslip.overtimeHours > 0">
              <td>Overtime ({{ payslip.overtimeHours }} h x {{ settings.overtimeMultiplier }})</td>
              <td class="money text-right">{{ payslip.gross - regularPay | money }}</td>
            </tr>
            <tr v-if="payslip.payType !== 'Hourly'">
              <td>Monthly salary</td>
              <td class="money text-right">{{ payslip.gross | money }}</td>
            </tr>
            <tr class="subtotal"><td>Gross pay</td><td class="money text-right">{{ payslip.gross | money }}</td></tr>

            <tr class="section"><td colspan="2">Deductions</td></tr>
            <tr><td>Income tax</td><td class="money text-right">-{{ payslip.tax | money }}</td></tr>
            <tr><td>Social contribution ({{ settings.socialRate | percent }})</td><td class="money text-right">-{{ payslip.social | money }}</td></tr>
            <tr><td>Pension ({{ payslip.pension > 0 ? 'opted in' : 'not enrolled' }})</td><td class="money text-right">-{{ payslip.pension | money }}</td></tr>
            <tr><td>Other deductions</td><td class="money text-right">-{{ payslip.otherDeductions | money }}</td></tr>
            <tr class="subtotal"><td>Total deductions</td><td class="money text-right">-{{ totalDeductions | money }}</td></tr>

            <tr class="net"><td>Net pay</td><td class="money text-right" data-test="payslip-net">{{ payslip.net | money }}</td></tr>
          </tbody>
        </table>
      </el-card>
    </template>
    <el-empty v-else-if="!loading" description="Payslip not found" />
  </div>
</template>

<script>
import { mapState } from 'vuex'
import PageHeader from '@/components/PageHeader.vue'
import departmentsMixin from '@/mixins/departmentsMixin'
import roleMixin from '@/mixins/roleMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { payslipsApi, payRunsApi } from '@/api'
import { round2 } from '@/utils/payroll'
import { toCsv, downloadCsv } from '@/utils/csv'

export default {
  name: 'PayslipView',
  components: { PageHeader },
  mixins: [departmentsMixin, roleMixin, notifyMixin],
  props: {
    id: { type: [String, Number], required: true }
  },
  data () {
    return {
      loading: false,
      payslip: null,
      run: null
    }
  },
  computed: {
    ...mapState('settings', ['settings']),
    totalDeductions () {
      const p = this.payslip
      return round2(p.tax + p.social + p.pension + p.otherDeductions)
    },
    regularPay () {
      const p = this.payslip
      if (p.payType !== 'Hourly') return p.gross
      const ot = p.overtimeHours * (this.settings.overtimeMultiplier || 1.5)
      return round2(p.gross * p.regularHours / (p.regularHours + ot || 1))
    }
  },
  created () {
    this.load()
  },
  methods: {
    async load () {
      this.loading = true
      try {
        const payslip = await payslipsApi.get(this.id)
        if (!this.can('payruns.view') && payslip.employeeId !== this.currentUser.employeeId) {
          this.$router.replace({ name: 'forbidden' })
          return
        }
        this.payslip = payslip
        this.run = await payRunsApi.get(payslip.payRunId)
      } catch (err) {
        if (!(err.response && err.response.status === 404)) this.notifyError(err)
      } finally {
        this.loading = false
      }
    },
    print () {
      window.print()
    },
    exportCsv () {
      const p = this.payslip
      const rows = [
        { item: 'Employee', amount: `${p.employeeName} (${p.employeeNo})` },
        { item: 'Pay run', amount: this.run ? this.run.name : p.payRunId },
        { item: 'Regular hours', amount: p.regularHours },
        { item: 'Overtime hours', amount: p.overtimeHours },
        { item: 'Gross', amount: p.gross.toFixed(2) },
        { item: 'Income tax', amount: p.tax.toFixed(2) },
        { item: 'Social contribution', amount: p.social.toFixed(2) },
        { item: 'Pension', amount: p.pension.toFixed(2) },
        { item: 'Other deductions', amount: p.otherDeductions.toFixed(2) },
        { item: 'Net', amount: p.net.toFixed(2) }
      ]
      const name = `payslip-${p.employeeNo}-${this.run ? this.run.periodStart.slice(0, 7) : p.payRunId}.csv`
      downloadCsv(name, toCsv([{ key: 'item', label: 'Item' }, { key: 'amount', label: 'Amount (USD)' }], rows))
    }
  }
}
</script>

<style scoped>
.payslip {
  max-width: 760px;
}
.payslip-head {
  display: flex;
  justify-content: space-between;
  border-bottom: 2px solid #303133;
  padding-bottom: 12px;
  margin-bottom: 12px;
}
.payslip-head h2 {
  margin: 0;
}
.breakdown {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.breakdown td {
  padding: 6px 4px;
  border-bottom: 1px solid #ebeef5;
}
.breakdown .section td {
  font-weight: 600;
  padding-top: 14px;
  color: #606266;
}
.breakdown .subtotal td {
  font-weight: 600;
}
.breakdown .net td {
  font-size: 18px;
  font-weight: 700;
  border-top: 2px solid #303133;
}
</style>
