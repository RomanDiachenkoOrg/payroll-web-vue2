import { timesheetsApi, employeesApi, auditHeaders } from '@/api'
import EventBus from '@/utils/eventBus'

export default {
  namespaced: true,
  state: () => ({
    pendingCount: 0
  }),
  mutations: {
    SET_PENDING (state, n) {
      state.pendingCount = n
    }
  },
  actions: {
    /**
     * Loads timesheets visible to the current user, joined with employee info.
     */
    async fetchVisible ({ rootState, rootGetters }, { status } = {}) {
      const user = rootState.auth.user
      const params = { _sort: 'weekStart', _order: 'desc' }
      if (status) params.status = status
      if (rootGetters['auth/isEmployee']) params.employeeId = user.employeeId

      const [items, employees] = await Promise.all([
        timesheetsApi.list(params),
        employeesApi.list()
      ])
      const byId = {}
      employees.forEach(e => { byId[e.id] = e })
      return items
        .map(t => Object.assign({}, t, { employee: byId[t.employeeId] || null }))
        .filter(t => {
          if (rootGetters['auth/isManager']) {
            return t.employee && t.employee.departmentId === user.departmentId
          }
          return true
        })
    },

    async refreshPending ({ commit, dispatch }) {
      const list = await dispatch('fetchVisible', { status: 'Submitted' })
      commit('SET_PENDING', list.length)
      return list.length
    },

    async save (ctx, timesheet) {
      const data = Object.assign({}, timesheet)
      delete data.employee
      const saved = data.id
        ? await timesheetsApi.update(data.id, data)
        : await timesheetsApi.create(data)
      EventBus.$emit('timesheet-changed', saved)
      return saved
    },

    async submit ({ dispatch }, timesheet) {
      const saved = await dispatch('save', Object.assign({}, timesheet, {
        status: 'Submitted',
        submittedAt: new Date().toISOString(),
        rejectReason: null
      }))
      dispatch('refreshPending')
      return saved
    },

    async review ({ dispatch, rootState }, { timesheet, approve, reason }) {
      const patch = {
        status: approve ? 'Approved' : 'Rejected',
        reviewedBy: rootState.auth.user.email,
        rejectReason: approve ? null : reason
      }
      const action = approve ? 'approve' : 'reject'
      const saved = await timesheetsApi.patch(timesheet.id, patch,
        auditHeaders(action, `${approve ? 'Approved' : 'Rejected'} timesheet for week ${timesheet.weekStart}${reason ? ': ' + reason : ''}`))
      EventBus.$emit('timesheet-changed', saved)
      dispatch('refreshPending')
      return saved
    }
  }
}
