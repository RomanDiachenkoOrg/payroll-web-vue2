import { payRunsApi, payslipsApi, employeesApi, timesheetsApi, auditHeaders } from '@/api'
import { calculatePayslip, round2, sumPayslips } from '@/utils/payroll'
import EventBus from '@/utils/eventBus'

export const STATUS_FLOW = ['Draft', 'Calculated', 'Approved', 'Paid']

export default {
  namespaced: true,
  state: () => ({
    items: [],
    loading: false
  }),
  getters: {
    lastPaid: state => state.items
      .filter(r => r.status === 'Paid')
      .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))[0] || null,
    openRuns: state => state.items.filter(r => r.status !== 'Paid')
  },
  mutations: {
    SET_ITEMS (state, items) {
      state.items = items
    },
    UPSERT (state, run) {
      const i = state.items.findIndex(r => r.id === run.id)
      if (i >= 0) state.items.splice(i, 1, run)
      else state.items.push(run)
    },
    SET_LOADING (state, value) {
      state.loading = value
    }
  },
  actions: {
    async fetch ({ commit }) {
      commit('SET_LOADING', true)
      try {
        const items = await payRunsApi.list({ _sort: 'periodStart', _order: 'desc' })
        commit('SET_ITEMS', items)
        return items
      } finally {
        commit('SET_LOADING', false)
      }
    },

    async create ({ commit, rootState }, { name, periodStart, periodEnd, payDate }) {
      const run = await payRunsApi.create({
        name,
        periodStart,
        periodEnd,
        payDate,
        status: 'Draft',
        totalNet: 0,
        createdBy: rootState.auth.user.email,
        createdAt: new Date().toISOString(),
        calculatedAt: null,
        approvedAt: null,
        paidAt: null
      }, auditHeaders('create', `Created pay run ${name}`))
      commit('UPSERT', run)
      return run
    },

    /**
     * (Re)calculates all payslips of a Draft or Calculated pay run.
     */
    async calculate ({ commit, dispatch, rootState }, run) {
      if (!['Draft', 'Calculated'].includes(run.status)) {
        throw new Error(`A ${run.status.toLowerCase()} pay run cannot be recalculated`)
      }
      const settings = await dispatch('settings/fetch', { force: true }, { root: true })
      const [employees, timesheets, existing] = await Promise.all([
        employeesApi.list({ status: 'Active' }),
        timesheetsApi.list({ status: 'Approved', weekStart_gte: run.periodStart, weekStart_lte: run.periodEnd }),
        payslipsApi.list({ payRunId: run.id })
      ])
      await Promise.all(existing.map(p => payslipsApi.remove(p.id)))

      const lines = []
      for (const e of employees) {
        const ts = timesheets.filter(t => t.employeeId === e.id)
        const calc = calculatePayslip(e, ts, settings)
        if (calc.gross <= 0) continue
        lines.push(Object.assign({
          payRunId: run.id,
          employeeId: e.id,
          employeeName: `${e.firstName} ${e.lastName}`,
          employeeNo: e.employeeNo,
          departmentId: e.departmentId,
          payType: e.payType
        }, calc))
      }
      // json-server has no bulk insert; keep it sequential so ids stay ordered
      const created = []
      for (const line of lines) {
        created.push(await payslipsApi.create(line))
      }
      const totals = sumPayslips(created)
      const updated = await payRunsApi.patch(run.id, {
        status: 'Calculated',
        calculatedAt: new Date().toISOString(),
        totalGross: totals.gross,
        totalNet: round2(totals.net),
        employeeCount: created.length
      }, auditHeaders('calculate', `Calculated ${created.length} payslips for ${run.name} by ${rootState.auth.user.email}`))
      commit('UPSERT', updated)
      EventBus.$emit('payrun-changed', updated)
      return { run: updated, payslips: created }
    },

    async transition ({ commit }, { run, to }) {
      const from = STATUS_FLOW.indexOf(run.status)
      if (STATUS_FLOW.indexOf(to) !== from + 1) {
        throw new Error(`Cannot move pay run from ${run.status} to ${to}`)
      }
      const stamp = { Approved: 'approvedAt', Paid: 'paidAt' }[to]
      const patch = { status: to }
      if (stamp) patch[stamp] = new Date().toISOString()
      const action = to === 'Paid' ? 'paid' : to.toLowerCase().replace(/ed$/, 'e')
      const updated = await payRunsApi.patch(run.id, patch, auditHeaders(action, `${run.name}: ${run.status} -> ${to}`))
      commit('UPSERT', updated)
      EventBus.$emit('payrun-changed', updated)
      return updated
    },

    async remove ({ dispatch }, run) {
      const slips = await payslipsApi.list({ payRunId: run.id })
      await Promise.all(slips.map(p => payslipsApi.remove(p.id)))
      await payRunsApi.remove(run.id, auditHeaders('delete', `Deleted pay run ${run.name}`))
      return dispatch('fetch')
    }
  }
}
