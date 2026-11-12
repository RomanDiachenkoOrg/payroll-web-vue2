<template>
  <div v-loading="loading" class="page">
    <template v-if="employee">
      <page-header
        :title="`${employee.firstName} ${employee.lastName}`"
        :subtitle="`${employee.employeeNo} - ${employee.position}`"
        :back="selfView ? false : { name: 'employees' }"
      >
        <el-button v-if="canEdit" icon="el-icon-edit" @click="$router.push({ name: 'employee-edit', params: { id: employee.id } })">Edit</el-button>
        <el-button v-if="canEdit && employee.status === 'Active'" type="danger" plain @click="deactivate">Deactivate</el-button>
      </page-header>

      <el-row :gutter="16">
        <el-col :lg="10">
          <el-card shadow="never">
            <div slot="header">Profile</div>
            <el-descriptions :column="1" border size="small">
              <el-descriptions-item label="Status"><status-tag :status="employee.status" /></el-descriptions-item>
              <el-descriptions-item label="Email">{{ employee.email }}</el-descriptions-item>
              <el-descriptions-item label="Phone">{{ employee.phone || '-' }}</el-descriptions-item>
              <el-descriptions-item label="Department">{{ departmentName(employee.departmentId) }}</el-descriptions-item>
              <el-descriptions-item label="Hire date">{{ employee.hireDate | date }}</el-descriptions-item>
              <el-descriptions-item label="Pay type">{{ employee.payType }}</el-descriptions-item>
              <el-descriptions-item :label="employee.payType === 'Hourly' ? 'Hourly rate' : 'Annual salary'">
                <span class="money">{{ currentPay | money }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="Pension">{{ employee.pensionOptIn ? 'Opted in' : 'Not enrolled' }}</el-descriptions-item>
              <el-descriptions-item label="Deductions">
                <span v-if="!employee.deductions || !employee.deductions.length">None</span>
                <div v-for="d in employee.deductions" :key="d.typeId">{{ d.name }}: {{ d.amount | money }}</div>
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>

        <el-col :lg="14">
          <el-card shadow="never">
            <div slot="header" class="card-header">
              <span>Salary history</span>
              <el-button v-if="canEdit && employee.status === 'Active'" size="mini" type="primary" icon="el-icon-plus" @click="raiseVisible = true">
                Add raise
              </el-button>
            </div>
            <el-table :data="salaryHistory" size="small" empty-text="No salary history">
              <el-table-column label="Effective" width="130">
                <template slot-scope="{ row }">{{ row.effectiveDate | date }}</template>
              </el-table-column>
              <el-table-column label="Amount" align="right">
                <template slot-scope="{ row }">
                  <span class="money">{{ row.amount | money }}</span>
                  <span class="muted">{{ row.payType === 'Hourly' ? '/h' : '/yr' }}</span>
                </template>
              </el-table-column>
              <el-table-column label="Change" align="right" width="100">
                <template slot-scope="{ row }">{{ row.change }}</template>
              </el-table-column>
              <el-table-column prop="reason" label="Reason" />
            </el-table>
          </el-card>

          <el-card shadow="never" class="mt-16">
            <div slot="header">Payslips</div>
            <el-table :data="payslips" size="small" empty-text="No payslips yet">
              <el-table-column label="Pay run">
                <template slot-scope="{ row }">{{ runName(row.payRunId) }}</template>
              </el-table-column>
              <el-table-column label="Gross" align="right">
                <template slot-scope="{ row }"><span class="money">{{ row.gross | money }}</span></template>
              </el-table-column>
              <el-table-column label="Net" align="right">
                <template slot-scope="{ row }"><span class="money">{{ row.net | money }}</span></template>
              </el-table-column>
              <el-table-column width="90">
                <template slot-scope="{ row }">
                  <router-link :to="{ name: 'payslip', params: { id: row.id } }">View</router-link>
                </template>
              </el-table-column>
            </el-table>
          </el-card>
        </el-col>
      </el-row>

      <salary-raise-dialog
        :visible="raiseVisible"
        :saving="saving"
        :employee="employee"
        @close="raiseVisible = false"
        @confirm="addRaise"
      />
    </template>
    <el-empty v-else-if="!loading" description="Employee not found" />
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import SalaryRaiseDialog from '@/components/SalaryRaiseDialog.vue'
import departmentsMixin from '@/mixins/departmentsMixin'
import roleMixin from '@/mixins/roleMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { employeesApi, salaryHistoryApi, payslipsApi, payRunsApi, auditHeaders } from '@/api'
import EventBus from '@/utils/eventBus'

export default {
  name: 'EmployeeDetail',
  components: { PageHeader, StatusTag, SalaryRaiseDialog },
  mixins: [departmentsMixin, roleMixin, notifyMixin],
  props: {
    id: { type: [String, Number], required: true },
    selfView: { type: Boolean, default: false }
  },
  data () {
    return {
      loading: false,
      saving: false,
      employee: null,
      history: [],
      payslips: [],
      runs: [],
      raiseVisible: false
    }
  },
  computed: {
    canEdit () {
      return !this.selfView && this.can('employees.edit')
    },
    currentPay () {
      if (!this.employee) return null
      return this.employee.payType === 'Hourly' ? this.employee.hourlyRate : this.employee.annualSalary
    },
    salaryHistory () {
      const sorted = this.history.slice().sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))
      return sorted.map((h, i) => {
        const prev = sorted[i - 1]
        let change = '-'
        if (prev && prev.amount && prev.payType === h.payType) {
          const pct = (h.amount - prev.amount) / prev.amount * 100
          change = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`
        }
        return Object.assign({}, h, { change })
      }).reverse()
    }
  },
  created () {
    this.load()
  },
  methods: {
    async load () {
      this.loading = true
      try {
        const [employee, history, payslips, runs] = await Promise.all([
          employeesApi.get(this.id),
          salaryHistoryApi.list({ employeeId: this.id }),
          payslipsApi.list({ employeeId: this.id, _sort: 'id', _order: 'desc' }),
          payRunsApi.list()
        ])
        this.employee = employee
        this.history = history
        this.runs = runs
        const visible = this.can('payruns.view') ? runs : runs.filter(r => r.status === 'Approved' || r.status === 'Paid')
        const ids = visible.map(r => r.id)
        this.payslips = payslips.filter(p => ids.includes(p.payRunId))
      } catch (err) {
        if (!(err.response && err.response.status === 404)) this.notifyError(err, 'Could not load employee')
      } finally {
        this.loading = false
      }
    },
    runName (id) {
      const r = this.runs.find(x => x.id === id)
      return r ? r.name : `#${id}`
    },
    async addRaise (raise) {
      this.saving = true
      try {
        const e = this.employee
        await salaryHistoryApi.create({
          employeeId: e.id,
          effectiveDate: raise.effectiveDate,
          amount: raise.amount,
          payType: e.payType,
          reason: raise.reason
        })
        const field = e.payType === 'Hourly' ? 'hourlyRate' : 'annualSalary'
        this.employee = await employeesApi.patch(e.id, { [field]: raise.amount },
          auditHeaders('raise', `${raise.reason}: ${e.firstName} ${e.lastName} -> ${raise.amount}`))
        this.history = await salaryHistoryApi.list({ employeeId: e.id })
        this.raiseVisible = false
        EventBus.$emit('employee-saved', this.employee)
        this.notifySuccess('Salary updated')
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.saving = false
      }
    },
    async deactivate () {
      const e = this.employee
      const ok = await this.confirmAction(`Deactivate ${e.firstName} ${e.lastName}?`, 'Deactivate employee', 'Deactivate')
      if (!ok) return
      try {
        this.employee = await employeesApi.deactivate(e)
        EventBus.$emit('employee-saved', this.employee)
        this.notifySuccess('Employee deactivated')
      } catch (err) {
        this.notifyError(err)
      }
    }
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
