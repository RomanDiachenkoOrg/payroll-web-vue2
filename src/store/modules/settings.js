import { settingsApi } from '@/api'
import { DEFAULT_SETTINGS } from '@/utils/payroll'

export default {
  namespaced: true,
  state: () => ({
    settings: Object.assign({ payDay: 28, companyName: 'Acme Corp', currency: 'USD' }, DEFAULT_SETTINGS),
    loaded: false
  }),
  mutations: {
    SET_SETTINGS (state, settings) {
      state.settings = settings
      state.loaded = true
    }
  },
  actions: {
    async fetch ({ commit, state }, { force = false } = {}) {
      if (state.loaded && !force) return state.settings
      const settings = await settingsApi.get()
      commit('SET_SETTINGS', settings)
      return settings
    },
    async save ({ commit }, settings) {
      const saved = await settingsApi.save(settings)
      commit('SET_SETTINGS', saved)
      return saved
    }
  }
}
