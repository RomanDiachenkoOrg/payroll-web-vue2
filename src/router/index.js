import Vue from 'vue'
import VueRouter from 'vue-router'
import store from '@/store'
import routes from './routes'

Vue.use(VueRouter)

const router = new VueRouter({
  mode: 'history',
  base: process.env.BASE_URL,
  routes,
  scrollBehavior: () => ({ x: 0, y: 0 })
})

router.beforeEach((to, from, next) => {
  const isAuthenticated = store.getters['auth/isAuthenticated']

  if (to.meta.public) {
    if (to.name === 'login' && isAuthenticated) return next({ name: 'dashboard' })
    return next()
  }
  if (!isAuthenticated) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }
  const permission = to.matched.map(r => r.meta.permission).filter(Boolean).pop()
  if (permission && !store.getters['auth/can'](permission)) {
    return next({ name: 'forbidden' })
  }
  next()
})

router.afterEach(to => {
  const title = to.meta.title
  document.title = title ? `${title} - Acme Payroll` : 'Acme Payroll'
})

// Swallow redundant navigation errors (vue-router 3.1+ returns promises).
const originalPush = VueRouter.prototype.push
VueRouter.prototype.push = function push (location, onComplete, onAbort) {
  if (onComplete || onAbort) return originalPush.call(this, location, onComplete, onAbort)
  return originalPush.call(this, location).catch(err => {
    if (VueRouter.isNavigationFailure(err)) return err
    return Promise.reject(err)
  })
}

export default router
