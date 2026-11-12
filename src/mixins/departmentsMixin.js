import { mapGetters, mapState } from 'vuex'

// Makes the department list available to a component and loads it on demand.
export default {
  computed: {
    ...mapState('departments', { departments: 'items' }),
    ...mapGetters('departments', { departmentName: 'nameOf', departmentOptions: 'options' })
  },
  created () {
    this.$store.dispatch('departments/fetch').catch(() => {})
  }
}
