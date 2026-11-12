<template>
  <div class="page">
    <page-header title="Departments">
      <el-button v-if="can('departments.edit')" type="primary" icon="el-icon-plus" @click="openEdit(null)">New department</el-button>
    </page-header>

    <el-table v-loading="loading" :data="rows" border stripe>
      <el-table-column prop="code" label="Code" width="90" />
      <el-table-column prop="name" label="Name" min-width="160" />
      <el-table-column prop="costCenter" label="Cost center" width="130" />
      <el-table-column prop="location" label="Location" min-width="120" />
      <el-table-column label="Active employees" width="150" align="right">
        <template slot-scope="{ row }">
          <router-link :to="{ name: 'employees', query: { departmentId: row.id } }">{{ row.activeCount }}</router-link>
        </template>
      </el-table-column>
      <el-table-column v-if="can('departments.edit')" label="Actions" width="180">
        <template slot-scope="{ row }">
          <el-button size="mini" icon="el-icon-edit" @click="openEdit(row)">Edit</el-button>
          <el-button size="mini" type="danger" plain icon="el-icon-delete" @click="remove(row)">Delete</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog :title="form.id ? 'Edit department' : 'New department'" :visible.sync="dialogVisible" width="460px">
      <el-form ref="form" :model="form" :rules="rules" label-width="110px" @submit.native.prevent="save">
        <el-form-item label="Name" prop="name">
          <el-input id="dept-name" v-model="form.name" maxlength="60" />
        </el-form-item>
        <el-form-item label="Code" prop="code">
          <el-input id="dept-code" v-model="form.code" maxlength="6" />
        </el-form-item>
        <el-form-item label="Cost center" prop="costCenter">
          <el-input id="dept-cc" v-model="form.costCenter" />
        </el-form-item>
        <el-form-item label="Location" prop="location">
          <el-input id="dept-location" v-model="form.location" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button @click="dialogVisible = false">Cancel</el-button>
        <el-button type="primary" :loading="saving" @click="save">Save</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import PageHeader from '@/components/PageHeader.vue'
import roleMixin from '@/mixins/roleMixin'
import notifyMixin from '@/mixins/notifyMixin'
import { employeesApi } from '@/api'

export default {
  name: 'DepartmentList',
  components: { PageHeader },
  mixins: [roleMixin, notifyMixin],
  data () {
    return {
      loading: false,
      saving: false,
      employees: [],
      dialogVisible: false,
      form: {},
      rules: {
        name: [
          { required: true, message: 'Name is required', trigger: 'blur' },
          { validator: this.validateUniqueName, trigger: 'blur' }
        ],
        code: [
          { required: true, message: 'Code is required', trigger: 'blur' },
          { pattern: /^[A-Z]{2,6}$/, message: 'Use 2-6 uppercase letters', trigger: 'blur' }
        ]
      }
    }
  },
  computed: {
    ...mapState('departments', { departments: 'items' }),
    rows () {
      return this.departments.map(d => Object.assign({}, d, {
        activeCount: this.employees.filter(e => e.departmentId === d.id && e.status === 'Active').length
      }))
    }
  },
  created () {
    this.load()
  },
  methods: {
    async load () {
      this.loading = true
      try {
        const [employees] = await Promise.all([
          employeesApi.list(),
          this.$store.dispatch('departments/fetch', { force: true })
        ])
        this.employees = employees
      } catch (err) {
        this.notifyError(err)
      } finally {
        this.loading = false
      }
    },
    validateUniqueName (rule, value, cb) {
      const dup = this.departments.some(d => d.name.toLowerCase() === String(value).trim().toLowerCase() && d.id !== this.form.id)
      cb(dup ? new Error('A department with this name already exists') : undefined)
    },
    openEdit (row) {
      this.form = row
        ? { id: row.id, name: row.name, code: row.code, costCenter: row.costCenter, location: row.location }
        : { id: null, name: '', code: '', costCenter: '', location: '' }
      this.dialogVisible = true
      this.$nextTick(() => this.$refs.form && this.$refs.form.clearValidate())
    },
    save () {
      this.$refs.form.validate(async valid => {
        if (!valid) return
        this.saving = true
        try {
          const dept = Object.assign({}, this.form, { name: this.form.name.trim() })
          if (!dept.id) delete dept.id
          await this.$store.dispatch('departments/save', dept)
          this.dialogVisible = false
          this.notifySuccess('Department saved')
        } catch (err) {
          this.notifyError(err)
        } finally {
          this.saving = false
        }
      })
    },
    async remove (row) {
      if (row.activeCount > 0) {
        this.$alert(`${row.name} still has ${row.activeCount} active employee(s). Move or deactivate them before deleting the department.`,
          'Cannot delete department', { type: 'error' })
        return
      }
      if (!(await this.confirmAction(`Delete department ${row.name}?`, 'Delete department', 'Delete'))) return
      try {
        await this.$store.dispatch('departments/remove', row.id)
        this.notifySuccess('Department deleted')
      } catch (err) {
        this.notifyError(err)
      }
    }
  }
}
</script>
