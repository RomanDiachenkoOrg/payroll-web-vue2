<template>
  <div v-loading="loading" class="page">
    <page-header :title="title" :back="{ name: 'timesheets' }">
      <status-tag v-if="form.id" :status="form.status" />
    </page-header>

    <el-alert
      v-if="form.status === 'Rejected' && form.rejectReason"
      type="error"
      :title="`Rejected: ${form.rejectReason}`"
      :closable="false"
      show-icon
      class="reject-alert"
    />

    <el-card shadow="never">
      <el-form ref="form" :model="form" :rules="rules" label-width="120px" @submit.native.prevent>
        <el-form-item v-if="isAdmin" label="Employee" prop="employeeId">
          <el-select id="ts-employee" v-model="form.employeeId" filterable :disabled="!editable || !!form.id" placeholder="Select employee">
            <el-option v-for="e in employees" :key="e.id" :label="`${e.firstName} ${e.lastName}`" :value="e.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="Week starting" prop="weekStart">
          <el-date-picker
            id="ts-week"
            v-model="form.weekStart"
            type="week"
            format="'Week of' MMM d, yyyy"
            value-format="yyyy-MM-dd"
            :picker-options="{ firstDayOfWeek: 1 }"
            :disabled="!editable || !!form.id"
            placeholder="Pick a week"
            @change="onWeekChange"
          />
        </el-form-item>

        <el-form-item label="Hours">
          <table class="hours-grid">
            <thead>
              <tr>
                <th v-for="(e, i) in form.entries" :key="e.date">
                  <label :for="`hours-${i}`">{{ dayLabel(e.date) }}</label>
                </th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td v-for="(e, i) in form.entries" :key="e.date">
                  <el-input-number
                    :id="`hours-${i}`"
                    v-model="e.hours"
                    :min="0"
                    :max="24"
                    :step="0.5"
                    :precision="1"
                    :disabled="!editable"
                    controls-position="right"
                    size="mini"
                  />
                </td>
                <td class="total">
                  <strong>{{ totalHours }}</strong>
                  <div v-if="overtimeHours > 0" class="muted">{{ overtimeHours }} OT</div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="hoursError" class="el-form-item__error static-error">{{ hoursError }}</div>
        </el-form-item>

        <el-form-item label="Notes" prop="notes">
          <el-input id="ts-notes" v-model="form.notes" type="textarea" :rows="2" maxlength="300" :disabled="!editable" />
        </el-form-item>

        <el-form-item>
          <template v-if="editable">
            <el-button :loading="saving" @click="save(false)">Save draft</el-button>
            <el-button type="primary" :loading="saving" :disabled="totalHours <= 0" @click="save(true)">Submit for approval</el-button>
          </template>
          <template v-if="reviewable">
            <el-button type="success" :loading="saving" @click="approve">Approve</el-button>
            <el-button type="danger" plain @click="rejectVisible = true">Reject</el-button>
          </template>
          <el-button @click="$router.push({ name: 'timesheets' })">Close</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <reject-dialog :visible="rejectVisible" :saving="saving" @close="rejectVisible = false" @confirm="reject" />
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import RejectDialog from '@/components/RejectDialog.vue'
import roleMixin from '@/mixins/roleMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { timesheetsApi, employeesApi } from '@/api'
import { startOfWeek, weekDays, today, parseISODate, formatDate } from '@/utils/date'
import { splitWeek, round2 } from '@/utils/payroll'
import { isValidHours } from '@/utils/validators'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function buildEntries (weekStart, previous = []) {
  return weekDays(weekStart).map((date, i) => ({ date, hours: previous[i] ? previous[i].hours : 0 }))
}

export default {
  name: 'TimesheetEdit',
  components: { PageHeader, StatusTag, RejectDialog },
  mixins: [roleMixin, notifyMixin],
  props: {
    id: { type: [String, Number], default: null }
  },
  data () {
    const weekStart = startOfWeek(today())
    return {
      loading: false,
      saving: false,
      rejectVisible: false,
      employees: [],
      hoursError: '',
      form: {
        id: null,
        employeeId: this.$store.state.auth.user.employeeId,
        weekStart,
        entries: buildEntries(weekStart),
        status: 'Draft',
        notes: '',
        rejectReason: null
      },
      rules: {
        employeeId: [{ required: true, message: 'Employee is required', trigger: 'change' }],
        weekStart: [{ required: true, message: 'Week is required', trigger: 'change' }]
      }
    }
  },
  computed: {
    title () {
      return this.form.id ? `Timesheet - week of ${formatDate(this.form.weekStart)}` : 'New timesheet'
    },
    isOwn () {
      return this.form.employeeId === this.currentUser.employeeId
    },
    editable () {
      return ['Draft', 'Rejected'].includes(this.form.status) && (this.isOwn || this.isAdmin)
    },
    reviewable () {
      return this.form.id && this.form.status === 'Submitted' && this.can('timesheets.review') && !this.isOwn
    },
    totalHours () {
      return round2(this.form.entries.reduce((s, e) => s + (Number(e.hours) || 0), 0))
    },
    overtimeHours () {
      return splitWeek(this.totalHours, this.$store.state.settings.settings.overtimeThreshold).overtime
    }
  },
  async created () {
    this.loading = true
    try {
      if (this.isAdmin) {
        this.employees = await employeesApi.list({ status: 'Active', _sort: 'lastName' })
      }
      if (this.id) {
        const ts = await timesheetsApi.get(this.id)
        this.form = Object.assign({ notes: '', rejectReason: null }, ts, { entries: buildEntries(ts.weekStart, ts.entries) })
      }
    } catch (err) {
      this.notifyError(err, 'Could not load timesheet')
    } finally {
      this.loading = false
    }
  },
  methods: {
    dayLabel (date) {
      const d = parseISODate(date)
      return `${DAY_NAMES[d.getDay()]} ${d.getDate()}`
    },
    onWeekChange (value) {
      if (!value) return
      const monday = startOfWeek(value)
      this.form.weekStart = monday
      this.form.entries = buildEntries(monday, this.form.entries)
    },
    validateHours () {
      const bad = this.form.entries.find(e => !isValidHours(e.hours))
      this.hoursError = bad ? 'Hours per day must be between 0 and 24' : ''
      return !bad
    },
    async isDuplicateWeek () {
      if (this.form.id) return false
      const existing = await timesheetsApi.list({ employeeId: this.form.employeeId, weekStart: this.form.weekStart })
      return existing.length > 0
    },
    save (submit) {
      this.$refs.form.validate(async valid => {
        if (!valid || !this.validateHours()) return
        this.saving = true
        try {
          if (await this.isDuplicateWeek()) {
            this.$message.error('A timesheet for this week already exists')
            return
          }
          const payload = Object.assign({}, this.form)
          if (!payload.id) delete payload.id
          if (!submit) payload.status = 'Draft'
          const saved = submit
            ? await this.$store.dispatch('timesheets/submit', payload)
            : await this.$store.dispatch('timesheets/save', payload)
          this.notifySuccess(submit ? 'Timesheet submitted' : 'Draft saved')
          if (submit) {
            this.$router.push({ name: 'timesheets' })
          } else if (!this.form.id) {
            this.$router.replace({ name: 'timesheet-edit', params: { id: saved.id } })
          } else {
            this.form = Object.assign({}, this.form, saved)
          }
        } catch (err) {
          this.notifyError(err, 'Could not save timesheet')
        } finally {
          this.saving = false
        }
      })
    },
    async approve () {
      this.saving = true
      try {
        const saved = await this.$store.dispatch('timesheets/review', { timesheet: this.form, approve: true })
        this.form = Object.assign({}, this.form, saved)
        this.notifySuccess('Timesheet approved')
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.saving = false
      }
    },
    async reject (reason) {
      this.saving = true
      try {
        const saved = await this.$store.dispatch('timesheets/review', { timesheet: this.form, approve: false, reason })
        this.form = Object.assign({}, this.form, saved)
        this.rejectVisible = false
        this.notifySuccess('Timesheet rejected')
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.reject-alert {
  margin-bottom: 12px;
}
.hours-grid th {
  font-weight: 500;
  font-size: 12px;
  color: #606266;
  text-align: left;
  padding: 0 4px;
}
.hours-grid td {
  padding: 0 4px;
}
.hours-grid .el-input-number {
  width: 92px;
}
.total {
  min-width: 60px;
  text-align: center;
}
.static-error {
  position: static;
}
</style>
