import { departmentsApi } from '@/api'

export default {
  namespaced: true,
  state: () => ({
    items: [],
    loaded: false
  }),
  getters: {
    byId: state => id => state.items.find(d => d.id === Number(id)),
    nameOf: (state, getters) => id => {
      const d = getters.byId(id)
      return d ? d.name : '-'
    },
    options: state => state.items.map(d => ({ value: d.id, label: d.name }))
  },
  mutations: {
    SET_ITEMS (state, items) {
      state.items = items.slice().sort((a, b) => a.name.localeCompare(b.name))
      state.loaded = true
    }
  },
  actions: {
    async fetch ({ commit, state }, { force = false } = {}) {
      if (state.loaded && !force) return state.items
      const items = await departmentsApi.list()
      commit('SET_ITEMS', items)
      return items
    },
    async save ({ dispatch }, dept) {
      const saved = dept.id
        ? await departmentsApi.update(dept.id, dept)
        : await departmentsApi.create(dept)
      await dispatch('fetch', { force: true })
      return saved
    },
    async remove ({ dispatch }, id) {
      await departmentsApi.remove(id)
      await dispatch('fetch', { force: true })
    }
  }
}
