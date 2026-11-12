<template>
  <div class="page">
    <page-header title="Pay runs" subtitle="Monthly payroll processing">
      <el-button type="primary" icon="el-icon-plus" @click="openCreate">New pay run</el-button>
    </page-header>

    <el-table v-loading="loading" :data="items" border stripe>
      <el-table-column label="Pay run" min-width="160">
        <template slot-scope="{ row }">
          <router-link :to="{ name: 'payrun-detail', params: { id: row.id } }">{{ row.name }}</router-link>
        </template>
      </el-table-column>
      <el-table-column label="Period" min-width="210">
        <template slot-scope="{ row }">{{ row.periodStart | date }} - {{ row.periodEnd | date }}</template>
      </el-table-column>
      <el-table-column label="Pay date" width="130">
        <template slot-scope="{ row }">{{ row.payDate | date }}</template>
      </el-table-column>
      <el-table-column label="Status" width="120">
        <template slot-scope="{ row }">
          <status-tag :status="row.status" />
          <i v-if="row.status === 'Paid'" class="el-icon-lock muted" title="Locked" />
        </template>
      </el-table-column>
      <el-table-column label="Net total" width="150" align="right">
        <template slot-scope="{ row }"><span class="money">{{ row.totalNet | money }}</span></template>
      </el-table-column>
      <el-table-column label="Created by" prop="createdBy" min-width="160" />
    </el-table>

    <el-dialog title="New pay run" :visible.sync="createVisible" width="440px">
      <el-form ref="createForm" :model="createForm" :rules="createRules" label-width="110px" @submit.native.prevent>
        <el-form-item label="Month" prop="month">
          <el-date-picker id="run-month" v-model="createForm.month" type="month" value-format="yyyy-MM" placeholder="Pick a month" />
        </el-form-item>
        <el-form-item label="Pay date" prop="payDate">
          <el-date-picker id="run-paydate" v-model="createForm.payDate" type="date" value-format="yyyy-MM-dd" placeholder="Pick a date" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="createVisible = false">Cancel</el-button>
        <el-button type="primary" :loading="saving" @click="create">Create</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import notifyMixin from '@/mixins/notifyMixin'
import { monthRange, monthName, pad } from '@/utils/date'

export default {
  name: 'PayRunList',
  components: { PageHeader, StatusTag },
  mixins: [notifyMixin],
  data () {
    return {
      saving: false,
      createVisible: false,
      createForm: { month: '', payDate: '' },
      createRules: {
        month: [
          { required: true, message: 'Month is required', trigger: 'change' },
          { validator: this.validateMonth, trigger: 'change' }
        ],
        payDate: [{ required: true, message: 'Pay date is required', trigger: 'change' }]
      }
    }
  },
  computed: {
    ...mapState('payRuns', ['items', 'loading']),
    ...mapState('settings', ['settings'])
  },
  created () {
    this.$store.dispatch('payRuns/fetch').catch(err => this.notifyError(err))
  },
  watch: {
    'createForm.month' (value) {
      if (!value) return
      const [y, m] = value.split('-').map(Number)
      const last = new Date(y, m, 0).getDate()
      this.createForm.payDate = `${y}-${pad(m)}-${pad(Math.min(this.settings.payDay || 28, last))}`
    }
  },
  methods: {
    validateMonth (rule, value, cb) {
      if (!value) return cb()
      const { start } = monthRange(...value.split('-').map(Number))
      const exists = this.items.some(r => r.periodStart === start)
      cb(exists ? new Error('A pay run for this month already exists') : undefined)
    },
    openCreate () {
      this.createForm = { month: '', payDate: '' }
      this.createVisible = true
      this.$nextTick(() => this.$refs.createForm && this.$refs.createForm.clearValidate())
    },
    create () {
      this.$refs.createForm.validate(async valid => {
        if (!valid) return
        this.saving = true
        try {
          const [y, m] = this.createForm.month.split('-').map(Number)
          const { start, end } = monthRange(y, m)
          const run = await this.$store.dispatch('payRuns/create', {
            name: `${monthName(m)} ${y}`,
            periodStart: start,
            periodEnd: end,
            payDate: this.createForm.payDate
          })
          this.createVisible = false
          this.notifySuccess('Pay run created')
          this.$router.push({ name: 'payrun-detail', params: { id: run.id } })
        } catch (err) {
          this.notifyError(err)
        } finally {
          this.saving = false
        }
      })
    }
  }
}
</script>
