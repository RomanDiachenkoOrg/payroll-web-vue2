<template>
  <div v-loading="loading" class="page">
    <page-header title="Settings" subtitle="Payroll rules and rates">
      <el-button :disabled="!dirty" @click="reset">Discard changes</el-button>
      <el-button type="primary" :loading="saving" :disabled="!dirty" @click="save">Save settings</el-button>
    </page-header>

    <el-row v-if="form" :gutter="16">
      <el-col :lg="14">
        <el-card shadow="never">
          <div slot="header" class="card-header">
            <span>Income tax brackets (monthly gross)</span>
            <el-button size="mini" icon="el-icon-plus" @click="addBracket">Add bracket</el-button>
          </div>
          <el-table :data="form.taxBrackets" size="small">
            <el-table-column label="From (USD)">
              <template slot-scope="{ row, $index }">
                <el-input-number v-model="row.from" :min="0" :step="100" :precision="2" :disabled="$index === 0" controls-position="right" size="mini" :aria-label="`Bracket ${$index + 1} from`" />
              </template>
            </el-table-column>
            <el-table-column label="To (USD)">
              <template slot-scope="{ row, $index }">
                <span v-if="$index === form.taxBrackets.length - 1" class="muted">and above</span>
                <el-input-number v-else v-model="row.to" :min="0" :step="100" :precision="2" controls-position="right" size="mini" :aria-label="`Bracket ${$index + 1} to`" />
              </template>
            </el-table-column>
            <el-table-column label="Rate (%)" width="150">
              <template slot-scope="{ row, $index }">
                <el-input-number :value="row.rate * 100" :min="0" :max="100" :step="1" :precision="2" controls-position="right" size="mini" :aria-label="`Bracket ${$index + 1} rate`" @input="v => (row.rate = round4(v / 100))" />
              </template>
            </el-table-column>
            <el-table-column width="60">
              <template slot-scope="{ $index }">
                <el-button v-if="form.taxBrackets.length > 1" type="text" icon="el-icon-delete" aria-label="Remove bracket" @click="removeBracket($index)" />
              </template>
            </el-table-column>
          </el-table>
          <div v-if="bracketError" class="error-text">{{ bracketError }}</div>
        </el-card>

        <el-card shadow="never" class="mt-16">
          <div slot="header">Deduction types</div>
          <el-table :data="deductionTypes" size="small">
            <el-table-column prop="name" label="Name" />
            <el-table-column prop="description" label="Description" min-width="200" />
            <el-table-column label="Default amount" align="right">
              <template slot-scope="{ row }">{{ row.defaultAmount | money }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :lg="10">
        <el-card shadow="never">
          <div slot="header">Rates and schedule</div>
          <el-form label-width="190px" size="small">
            <el-form-item label="Social contribution (%)">
              <el-input-number id="socialRate" :value="form.socialRate * 100" :min="0" :max="50" :precision="2" @input="v => (form.socialRate = round4(v / 100))" />
            </el-form-item>
            <el-form-item label="Pension (%)">
              <el-input-number id="pensionRate" :value="form.pensionRate * 100" :min="0" :max="50" :precision="2" @input="v => (form.pensionRate = round4(v / 100))" />
            </el-form-item>
            <el-form-item label="Overtime after (h/week)">
              <el-input-number id="overtimeThreshold" v-model="form.overtimeThreshold" :min="1" :max="80" />
            </el-form-item>
            <el-form-item label="Overtime multiplier">
              <el-input-number id="overtimeMultiplier" v-model="form.overtimeMultiplier" :min="1" :max="3" :step="0.25" :precision="2" />
            </el-form-item>
            <el-form-item label="Pay day (day of month)">
              <el-input-number id="payDay" v-model="form.payDay" :min="1" :max="31" />
            </el-form-item>
            <el-form-item label="Company name">
              <el-input id="companyName" v-model="form.companyName" />
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import PageHeader from '@/components/PageHeader.vue'
import notifyMixin from '@/mixins/notifyMixin'
import { deductionTypesApi } from '@/api'

function clone (o) {
  return JSON.parse(JSON.stringify(o))
}

export default {
  name: 'Settings',
  components: { PageHeader },
  mixins: [notifyMixin],
  data () {
    return {
      loading: false,
      saving: false,
      form: null,
      original: null,
      deductionTypes: []
    }
  },
  computed: {
    dirty () {
      return this.form && JSON.stringify(this.form) !== JSON.stringify(this.original)
    },
    bracketError () {
      if (!this.form) return ''
      const b = this.form.taxBrackets
      for (let i = 0; i < b.length - 1; i++) {
        if (b[i].to == null || b[i].to <= b[i].from) return `Bracket ${i + 1}: "to" must be greater than "from"`
        if (b[i + 1].from !== b[i].to) return `Bracket ${i + 2} must start where bracket ${i + 1} ends`
      }
      return ''
    }
  },
  async created () {
    this.loading = true
    try {
      const [settings, types] = await Promise.all([
        this.$store.dispatch('settings/fetch', { force: true }),
        deductionTypesApi.list()
      ])
      this.original = clone(settings)
      this.form = clone(settings)
      this.deductionTypes = types
    } catch (err) {
      this.notifyError(err, 'Could not load settings')
    } finally {
      this.loading = false
    }
  },
  methods: {
    round4 (v) {
      return Math.round(Number(v) * 10000) / 10000
    },
    addBracket () {
      const b = this.form.taxBrackets
      const last = b[b.length - 1]
      const from = last.from + 1000
      last.to = from
      b.push({ from, to: null, rate: last.rate })
    },
    removeBracket (index) {
      const b = this.form.taxBrackets
      b.splice(index, 1)
      b[0].from = 0
      for (let i = 1; i < b.length; i++) b[i].from = b[i - 1].to
      b[b.length - 1].to = null
    },
    reset () {
      this.form = clone(this.original)
    },
    async save () {
      if (this.bracketError) {
        this.$message.error(this.bracketError)
        return
      }
      if (!(await this.confirmAction('New rates apply to pay runs calculated from now on. Continue?', 'Save settings', 'Save'))) return
      this.saving = true
      try {
        const saved = await this.$store.dispatch('settings/save', clone(this.form))
        this.original = clone(saved)
        this.form = clone(saved)
        this.notifySuccess('Settings saved')
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.error-text {
  color: #f56c6c;
  font-size: 12px;
  margin-top: 8px;
}
</style>
