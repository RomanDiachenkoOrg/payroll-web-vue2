<template>
  <el-tag :type="tagType" size="small" effect="light" class="status-tag">{{ status }}</el-tag>
</template>

<script>
const TYPES = {
  Active: 'success',
  Inactive: 'info',
  Draft: 'info',
  Submitted: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Calculated: 'warning',
  Paid: ''
}

export default {
  name: 'StatusTag',
  props: {
    status: { type: String, required: true }
  },
  computed: {
    tagType () {
      return Object.prototype.hasOwnProperty.call(TYPES, this.status) ? TYPES[this.status] : 'info'
    }
  }
}
</script>
