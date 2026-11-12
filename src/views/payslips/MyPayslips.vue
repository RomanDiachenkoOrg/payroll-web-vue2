<template>
  <div class="page">
    <page-header title="My payslips" />
    <el-table v-loading="loading" :data="rows" border stripe empty-text="No payslips yet">
      <el-table-column label="Pay run" min-width="160">
        <template slot-scope="{ row }">{{ row.run.name }}</template>
      </el-table-column>
      <el-table-column label="Pay date" width="140">
        <template slot-scope="{ row }">{{ row.run.payDate | date }}</template>
      </el-table-column>
      <el-table-column label="Status" width="120">
        <template slot-scope="{ row }"><status-tag :status="row.run.status" /></template>
      </el-table-column>
      <el-table-column label="Gross" align="right">
        <template slot-scope="{ row }"><span class="money">{{ row.gross | money }}</span></template>
      </el-table-column>
      <el-table-column label="Deductions" align="right">
        <template slot-scope="{ row }"><span class="money">{{ row.gross - row.net | money }}</span></template>
      </el-table-column>
      <el-table-column label="Net" align="right">
        <template slot-scope="{ row }"><strong class="money">{{ row.net | money }}</strong></template>
      </el-table-column>
      <el-table-column width="90">
        <template slot-scope="{ row }">
          <router-link :to="{ name: 'payslip', params: { id: row.id } }">Open</router-link>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import StatusTag from '@/components/StatusTag.vue'
import notifyMixin from '@/mixins/notifyMixin'
import { payslipsApi, payRunsApi } from '@/api'

export default {
  name: 'MyPayslips',
  components: { PageHeader, StatusTag },
  mixins: [notifyMixin],
  data () {
    return {
      loading: false,
      rows: []
    }
  },
  async created () {
    this.loading = true
    try {
      const employeeId = this.$store.state.auth.user.employeeId
      const [slips, runs] = await Promise.all([
        payslipsApi.list({ employeeId }),
        payRunsApi.list()
      ])
      const released = runs.filter(r => r.status === 'Approved' || r.status === 'Paid')
      this.rows = slips
        .map(s => Object.assign({}, s, { run: released.find(r => r.id === s.payRunId) }))
        .filter(s => s.run)
        .sort((a, b) => b.run.periodStart.localeCompare(a.run.periodStart))
    } catch (err) {
      this.notifyError(err, 'Could not load payslips')
    } finally {
      this.loading = false
    }
  }
}
</script>
