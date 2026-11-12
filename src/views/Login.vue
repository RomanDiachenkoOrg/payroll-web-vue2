<template>
  <div class="login-page">
    <el-card class="login-card" shadow="always">
      <div class="login-title">
        <span class="logo">$</span>
        <h1>Acme Payroll</h1>
      </div>
      <p class="muted">Sign in with your company account</p>

      <el-alert
        v-if="error"
        :title="error"
        type="error"
        show-icon
        :closable="false"
        class="login-error"
        data-test="login-error"
      />

      <el-form
        ref="form"
        :model="form"
        :rules="rules"
        label-position="top"
        @submit.native.prevent="submit"
      >
        <el-form-item label="Email" prop="email">
          <el-input id="email" v-model="form.email" name="email" autocomplete="username" placeholder="name@acme.test" />
        </el-form-item>
        <el-form-item label="Password" prop="password">
          <el-input
            id="password"
            v-model="form.password"
            name="password"
            type="password"
            autocomplete="current-password"
            show-password
          />
        </el-form-item>
        <el-button
          type="primary"
          native-type="submit"
          class="login-button"
          :loading="loading"
          data-test="login-submit"
        >
          Sign in
        </el-button>
      </el-form>

      <div class="demo-hint muted">
        Demo: admin@acme.test, manager@acme.test, employee@acme.test / Passw0rd!
      </div>
    </el-card>
  </div>
</template>

<script>
import { emailRule } from '@/utils/validators'

export default {
  name: 'Login',
  data () {
    return {
      form: { email: '', password: '' },
      loading: false,
      error: '',
      rules: {
        email: [
          { required: true, message: 'Email is required', trigger: 'blur' },
          emailRule()
        ],
        password: [
          { required: true, message: 'Password is required', trigger: 'blur' }
        ]
      }
    }
  },
  methods: {
    submit () {
      this.error = ''
      this.$refs.form.validate(async valid => {
        if (!valid) return
        this.loading = true
        try {
          await this.$store.dispatch('auth/login', this.form)
          const redirect = this.$route.query.redirect
          this.$router.push(typeof redirect === 'string' && redirect.startsWith('/') ? redirect : { name: 'dashboard' })
        } catch (err) {
          const status = err.response && err.response.status
          this.error = status === 401
            ? 'Invalid email or password'
            : 'Unable to sign in right now. Please try again later.'
          this.form.password = ''
        } finally {
          this.loading = false
        }
      })
    }
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1f2d3d 0%, #304156 100%);
}
.login-card {
  width: 380px;
}
.login-title {
  display: flex;
  align-items: center;
  gap: 10px;
}
.login-title h1 {
  font-size: 22px;
  margin: 0;
}
.logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: #409EFF;
  color: #fff;
  font-weight: bold;
}
.login-error {
  margin-bottom: 12px;
}
.login-button {
  width: 100%;
}
.demo-hint {
  margin-top: 16px;
  font-size: 12px;
}
</style>
