import http, { auditHeaders } from './http'
import resource from './resource'

export const authApi = {
  login (email, password) {
    return http.post('/auth/login', { email, password }).then(r => r.data)
  },
  logout () {
    return http.post('/auth/logout').catch(() => null)
  },
  me () {
    return http.get('/auth/me').then(r => r.data)
  }
}

export const departmentsApi = resource('departments')
export const employeesApi = Object.assign(resource('employees'), {
  findByEmail (email) {
    return http.get('/employees', { params: { email } }).then(r => r.data)
  },
  deactivate (employee) {
    return http.patch(`/employees/${employee.id}`, { status: 'Inactive' },
      auditHeaders('deactivate', `Deactivated employee ${employee.firstName} ${employee.lastName}`)).then(r => r.data)
  }
})
export const salaryHistoryApi = resource('salaryHistory')
export const deductionTypesApi = resource('deductionTypes')
export const timesheetsApi = resource('timesheets')
export const payRunsApi = resource('payRuns')
export const payslipsApi = resource('payslips')
export const usersApi = resource('users')
export const auditLogsApi = resource('auditLogs')

export const settingsApi = {
  get () {
    return http.get('/settings').then(r => r.data)
  },
  save (settings) {
    return http.put('/settings', settings, auditHeaders('update', 'Updated payroll settings')).then(r => r.data)
  }
}

export { auditHeaders }
