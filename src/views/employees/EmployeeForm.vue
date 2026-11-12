<template>
  <div v-loading="loading" class="page">
    <page-header :title="isEdit ? 'Edit employee' : 'New employee'" :back="isEdit ? { name: 'employee-detail', params: { id } } : { name: 'employees' }" />

    <el-card shadow="never">
      <el-form
        ref="form"
        :model="form"
        :rules="rules"
        label-width="150px"
        class="employee-form"
        @submit.native.prevent="save"
      >
        <el-row :gutter="24">
          <el-col :md="12">
            <el-form-item label="First name" prop="firstName">
              <el-input id="firstName" v-model="form.firstName" maxlength="50" />
            </el-form-item>
            <el-form-item label="Last name" prop="lastName">
              <el-input id="lastName" v-model="form.lastName" maxlength="50" />
            </el-form-item>
            <el-form-item label="Email" prop="email">
              <el-input id="email" v-model="form.email" type="email" />
            </el-form-item>
            <el-form-item label="Phone" prop="phone">
              <el-input id="phone" v-model="form.phone" />
            </el-form-item>
            <el-form-item label="Department" prop="departmentId">
              <el-select id="departmentId" v-model="form.departmentId" placeholder="Select department">
                <el-option v-for="d in departmentOptions" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>
            </el-form-item>
            <el-form-item label="Position" prop="position">
              <el-input id="position" v-model="form.position" />
            </el-form-item>
          </el-col>
          <el-col :md="12">
            <el-form-item label="Hire date" prop="hireDate">
              <el-date-picker id="hireDate" v-model="form.hireDate" type="date" value-format="yyyy-MM-dd" placeholder="Pick a date" />
            </el-form-item>
            <el-form-item label="Pay type" prop="payType">
              <el-radio-group v-model="form.payType">
                <el-radio-button label="Salaried" />
                <el-radio-button label="Hourly" />
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="form.payType === 'Salaried'" key="salary" label="Annual salary" prop="annualSalary">
              <el-input id="annualSalary" v-model.number="form.annualSalary" type="number">
                <template slot="prepend">$</template>
              </el-input>
            </el-form-item>
            <el-form-item v-else key="rate" label="Hourly rate" prop="hourlyRate">
              <el-input id="hourlyRate" v-model.number="form.hourlyRate" type="number">
                <template slot="prepend">$</template>
              </el-input>
            </el-form-item>
            <el-form-item label="Pension scheme">
              <el-checkbox id="pensionOptIn" v-model="form.pensionOptIn">Opted in ({{ settings.pensionRate | percent }} of gross)</el-checkbox>
            </el-form-item>
            <el-form-item label="Deductions">
              <el-select id="deductions" v-model="selectedDeductions" multiple placeholder="None">
                <el-option v-for="d in deductionTypes" :key="d.id" :label="`${d.name} ($${d.defaultAmount})`" :value="d.id" />
              </el-select>
            </el-form-item>
            <el-form-item v-if="isEdit" label="Status">
              <status-tag :status="form.status" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="saving">Save</el-button>
          <el-button @click="cancel">Cancel</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import departmentsMixin from '@/mixins/departmentsMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { employeesApi, salaryHistoryApi, deductionTypesApi, auditHeaders } from '@/api'
import { required, emailRule, positiveRule, notFutureRule } from '@/utils/validators'
import EventBus from '@/utils/eventBus'

function emptyEmployee () {
  return {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    departmentId: null,
    position: '',
    payType: 'Salaried',
    annualSalary: null,
    hourlyRate: null,
    hireDate: '',
    status: 'Active',
    pensionOptIn: false,
    deductions: []
  }
}

export default {
  name: 'EmployeeForm',
  components: { PageHeader, StatusTag },
  mixins: [departmentsMixin, notifyMixin],
  props: {
    id: { type: [String, Number], default: null }
  },
  data () {
    return {
      loading: false,
      saving: false,
      form: emptyEmployee(),
      original: null,
      deductionTypes: [],
      selectedDeductions: [],
      rules: {
        firstName: [required('First name is required')],
        lastName: [required('Last name is required')],
        email: [
          required('Email is required'),
          emailRule(),
          { validator: this.validateUniqueEmail, trigger: 'blur' }
        ],
        departmentId: [required('Department is required', 'change')],
        position: [required('Position is required')],
        hireDate: [required('Hire date is required', 'change'), notFutureRule()],
        payType: [required('Pay type is required', 'change')],
        annualSalary: [positiveRule('Annual salary')],
        hourlyRate: [positiveRule('Hourly rate')]
      }
    }
  },
  computed: {
    ...mapState('settings', ['settings']),
    isEdit () {
      return !!this.id
    }
  },
  async created () {
    this.loading = true
    try {
      this.deductionTypes = await deductionTypesApi.list()
      if (this.isEdit) {
        const emp = await employeesApi.get(this.id)
        this.original = emp
        this.form = Object.assign(emptyEmployee(), JSON.parse(JSON.stringify(emp)))
        this.selectedDeductions = (emp.deductions || []).map(d => d.typeId)
      }
    } catch (err) {
      this.notifyError(err, 'Could not load employee')
    } finally {
      this.loading = false
    }
  },
  methods: {
    async validateUniqueEmail (rule, value, callback) {
      if (!value) return callback()
      try {
        const matches = await employeesApi.findByEmail(value.trim().toLowerCase())
        const taken = matches.some(e => String(e.id) !== String(this.id))
        callback(taken ? new Error('This email is already used by another employee') : undefined)
      } catch (e) {
        callback()
      }
    },
    buildPayload () {
      const f = this.form
      const payload = Object.assign({}, f, {
        email: f.email.trim().toLowerCase(),
        firstName: f.firstName.trim(),
        lastName: f.lastName.trim(),
        annualSalary: f.payType === 'Salaried' ? Number(f.annualSalary) : null,
        hourlyRate: f.payType === 'Hourly' ? Number(f.hourlyRate) : null,
        deductions: this.selectedDeductions.map(typeId => {
          const existing = (f.deductions || []).find(d => d.typeId === typeId)
          const type = this.deductionTypes.find(t => t.id === typeId)
          return existing || { typeId, name: type.name, amount: type.defaultAmount }
        })
      })
      return payload
    },
    save () {
      this.$refs.form.validate(async valid => {
        if (!valid) return
        this.saving = true
        try {
          const payload = this.buildPayload()
          let saved
          if (this.isEdit) {
            saved = await employeesApi.update(this.id, payload, auditHeaders('update', `Updated employee ${payload.firstName} ${payload.lastName}`))
            await this.recordPayChange(saved)
          } else {
            const count = (await employeesApi.list()).length
            payload.employeeNo = 'E' + String(1001 + count)
            saved = await employeesApi.create(payload, auditHeaders('create', `Created employee ${payload.firstName} ${payload.lastName}`))
            await salaryHistoryApi.create({
              employeeId: saved.id,
              effectiveDate: saved.hireDate,
              amount: saved.payType === 'Hourly' ? saved.hourlyRate : saved.annualSalary,
              payType: saved.payType,
              reason: 'Hire'
            })
          }
          EventBus.$emit('employee-saved', saved)
          this.notifySuccess('Employee saved')
          this.$router.push({ name: 'employee-detail', params: { id: saved.id } })
        } catch (err) {
          this.notifyError(err, 'Could not save employee')
        } finally {
          this.saving = false
        }
      })
    },
    async recordPayChange (saved) {
      const o = this.original
      if (!o) return
      const before = o.payType === 'Hourly' ? o.hourlyRate : o.annualSalary
      const after = saved.payType === 'Hourly' ? saved.hourlyRate : saved.annualSalary
      if (before !== after || o.payType !== saved.payType) {
        await salaryHistoryApi.create({
          employeeId: saved.id,
          effectiveDate: new Date().toISOString().slice(0, 10),
          amount: after,
          payType: saved.payType,
          reason: 'Correction'
        })
      }
    },
    cancel () {
      this.$router.push(this.isEdit ? { name: 'employee-detail', params: { id: this.id } } : { name: 'employees' })
    }
  }
}
</script>

<style scoped>
.employee-form .el-select,
.employee-form .el-date-editor {
  width: 100%;
}
</style>
