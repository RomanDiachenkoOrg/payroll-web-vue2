import { authApi } from '@/api'
import { TOKEN_KEY } from '@/api/http'

const USER_KEY = 'payroll.user'

function readUser () {
  try {
    return JSON.parse(window.localStorage.getItem(USER_KEY))
  } catch (e) {
    return null
  }
}

// Which roles may access which areas of the app.
export const PERMISSIONS = {
  'dashboard.view': ['Admin', 'Manager', 'Employee'],
  'employees.view': ['Admin', 'Manager'],
  'employees.edit': ['Admin'],
  'timesheets.view': ['Admin', 'Manager', 'Employee'],
  'timesheets.review': ['Admin', 'Manager'],
  'payruns.view': ['Admin'],
  'payruns.manage': ['Admin'],
  'payslips.own': ['Admin', 'Manager', 'Employee'],
  'departments.view': ['Admin', 'Manager'],
  'departments.edit': ['Admin'],
  'reports.view': ['Admin', 'Manager'],
  'admin.view': ['Admin']
}

export default {
  namespaced: true,
  state: () => ({
    token: window.localStorage.getItem(TOKEN_KEY),
    user: readUser()
  }),
  getters: {
    isAuthenticated: state => !!state.token && !!state.user,
    role: state => (state.user ? state.user.role : null),
    isAdmin: (state, getters) => getters.role === 'Admin',
    isManager: (state, getters) => getters.role === 'Manager',
    isEmployee: (state, getters) => getters.role === 'Employee',
    can: (state, getters) => permission => {
      const roles = PERMISSIONS[permission]
      return !!roles && roles.includes(getters.role)
    }
  },
  mutations: {
    SET_SESSION (state, { token, user }) {
      state.token = token
      state.user = user
      window.localStorage.setItem(TOKEN_KEY, token)
      window.localStorage.setItem(USER_KEY, JSON.stringify(user))
    },
    CLEAR_SESSION (state) {
      state.token = null
      state.user = null
      window.localStorage.removeItem(TOKEN_KEY)
      window.localStorage.removeItem(USER_KEY)
    }
  },
  actions: {
    async login ({ commit }, { email, password }) {
      const { token, user } = await authApi.login(email.trim(), password)
      commit('SET_SESSION', { token, user })
      return user
    },
    async logout ({ commit }) {
      await authApi.logout()
      commit('CLEAR_SESSION')
    }
  }
}
