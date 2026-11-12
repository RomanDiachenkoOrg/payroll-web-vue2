import Vue from 'vue'
import Vuex from 'vuex'

import auth from './modules/auth'
import departments from './modules/departments'
import settings from './modules/settings'
import payRuns from './modules/payRuns'
import timesheets from './modules/timesheets'

Vue.use(Vuex)

export default new Vuex.Store({
  strict: process.env.NODE_ENV !== 'production',
  state: {
    sidebarCollapsed: false
  },
  mutations: {
    TOGGLE_SIDEBAR (state) {
      state.sidebarCollapsed = !state.sidebarCollapsed
    }
  },
  modules: {
    auth,
    departments,
    settings,
    payRuns,
    timesheets
  }
})
