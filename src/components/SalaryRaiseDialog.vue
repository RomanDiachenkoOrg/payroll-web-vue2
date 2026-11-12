<template>
  <el-dialog title="Add salary change" :visible="visible" width="460px" @close="$emit('close')">
    <el-form ref="form" :model="form" :rules="rules" label-width="140px" @submit.native.prevent>
      <el-form-item :label="employee.payType === 'Hourly' ? 'New hourly rate' : 'New annual salary'" prop="amount">
        <el-input-number id="raise-amount" v-model="form.amount" :min="0" :step="employee.payType === 'Hourly' ? 0.25 : 500" :precision="2" controls-position="right" />
        <div class="muted hint">Current: {{ currentAmount | money }}</div>
      </el-form-item>
      <el-form-item label="Effective date" prop="effectiveDate">
        <el-date-picker id="raise-date" v-model="form.effectiveDate" type="date" value-format="yyyy-MM-dd" placeholder="Pick a date" />
      </el-form-item>
      <el-form-item label="Reason" prop="reason">
        <el-select id="raise-reason" v-model="form.reason" allow-create filterable placeholder="Select or type">
          <el-option v-for="r in reasons" :key="r" :label="r" :value="r" />
        </el-select>
      </el-form-item>
    </el-form>
    <span slot="footer">
      <el-button @click="$emit('close')">Cancel</el-button>
      <el-button type="primary" :loading="saving" @click="submit">Save</el-button>
    </span>
  </el-dialog>
</template>

<script>
import { today } from '@/utils/date'
import { positiveRule, required } from '@/utils/validators'

export default {
  name: 'SalaryRaiseDialog',
  props: {
    visible: { type: Boolean, default: false },
    saving: { type: Boolean, default: false },
    employee: { type: Object, required: true }
  },
  data () {
    return {
      reasons: ['Annual review', 'Promotion', 'Market adjustment', 'Correction'],
      form: { amount: 0, effectiveDate: today(), reason: 'Annual review' },
      rules: {
        amount: [positiveRule('Amount')],
        effectiveDate: [required('Effective date is required', 'change')],
        reason: [required('Reason is required', 'change')]
      }
    }
  },
  computed: {
    currentAmount () {
      return this.employee.payType === 'Hourly' ? this.employee.hourlyRate : this.employee.annualSalary
    }
  },
  watch: {
    visible (v) {
      if (v) {
        this.form = { amount: this.currentAmount, effectiveDate: today(), reason: 'Annual review' }
        this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
      }
    }
  },
  methods: {
    submit () {
      this.$refs.form.validate(valid => {
        if (valid) this.$emit('confirm', Object.assign({}, this.form))
      })
    }
  }
}
</script>

<style scoped>
.hint {
  font-size: 12px;
  line-height: 1.4;
}
</style>
