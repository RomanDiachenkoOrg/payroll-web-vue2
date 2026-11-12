<template>
  <el-dialog title="Reject timesheet" :visible="visible" width="420px" @close="$emit('close')">
    <el-form ref="form" :model="form" :rules="rules" label-position="top" @submit.native.prevent>
      <el-form-item label="Reason" prop="reason">
        <el-input
          id="reject-reason"
          v-model="form.reason"
          type="textarea"
          :rows="3"
          maxlength="200"
          show-word-limit
          placeholder="Explain what needs to be corrected"
        />
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="$emit('close')">Cancel</el-button>
      <el-button type="danger" :loading="saving" @click="submit">Reject</el-button>
    </span>
  </el-dialog>
</template>

<script>
export default {
  name: 'RejectDialog',
  props: {
    visible: { type: Boolean, default: false },
    saving: { type: Boolean, default: false }
  },
  data () {
    return {
      form: { reason: '' },
      rules: {
        reason: [
          { required: true, message: 'A reason is required', trigger: 'blur' },
          { min: 5, message: 'Please give a little more detail', trigger: 'blur' }
        ]
      }
    }
  },
  watch: {
    visible (v) {
      if (v) {
        this.form.reason = ''
        this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
      }
    }
  },
  methods: {
    submit () {
      this.$refs.form.validate(valid => {
        if (valid) this.$emit('confirm', this.form.reason.trim())
      })
    }
  }
}
</script>
