// Thin wrappers around Element UI message boxes used across pages.
export default {
  methods: {
    confirmAction (message, title = 'Please confirm', confirmButtonText = 'Confirm') {
      return this.$confirm(message, title, {
        confirmButtonText,
        cancelButtonText: 'Cancel',
        type: 'warning'
      }).then(() => true).catch(() => false)
    },
    notifyError (err, fallback = 'Something went wrong') {
      const msg = (err && (err.userMessage || err.message)) || fallback
      this.$message.error(msg)
    },
    notifySuccess (message) {
      this.$message.success(message)
    }
  }
}
