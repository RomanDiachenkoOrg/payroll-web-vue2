<template>
  <employee-detail v-if="employeeId" :id="employeeId" self-view />
  <div v-else class="page">
    <el-empty description="Your account is not linked to an employee record." />
  </div>
</template>

<script>
import EmployeeDetail from './EmployeeDetail.vue'

export default {
  name: 'MyProfile',
  components: { EmployeeDetail },
  computed: {
    employeeId () {
      const user = this.$store.state.auth.user
      return user && user.employeeId
    }
  }
}
</script>
