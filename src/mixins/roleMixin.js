import { mapGetters, mapState } from 'vuex'

export default {
  computed: {
    ...mapState('auth', { currentUser: 'user' }),
    ...mapGetters('auth', ['can', 'isAdmin', 'isManager', 'isEmployee', 'role'])
  }
}
