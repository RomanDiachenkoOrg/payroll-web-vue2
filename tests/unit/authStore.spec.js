import Vuex from 'vuex'
import { createLocalVue } from '@vue/test-utils'
import auth from '@/store/modules/auth'
import { authApi } from '@/api'

jest.mock('@/api', () => ({
  authApi: {
    login: jest.fn(),
    logout: jest.fn(() => Promise.resolve())
  }
}))

const localVue = createLocalVue()
localVue.use(Vuex)

function makeStore () {
  return new Vuex.Store({ modules: { auth: Object.assign({}, auth, { state: auth.state }) } })
}

describe('auth store module', () => {
  beforeEach(() => {
    window.localStorage.clear()
    jest.clearAllMocks()
  })

  it('stores the session after a successful login', async () => {
    authApi.login.mockResolvedValue({ token: 'abc', user: { id: 2, role: 'Manager', name: 'Olivia Bennett' } })
    const store = makeStore()
    await store.dispatch('auth/login', { email: ' manager@acme.test ', password: 'Passw0rd!' })

    expect(authApi.login).toHaveBeenCalledWith('manager@acme.test', 'Passw0rd!')
    expect(store.getters['auth/isAuthenticated']).toBe(true)
    expect(store.getters['auth/isManager']).toBe(true)
    expect(window.localStorage.getItem('payroll.token')).toBe('abc')
  })

  it('applies role permissions', async () => {
    authApi.login.mockResolvedValue({ token: 't', user: { id: 3, role: 'Employee' } })
    const store = makeStore()
    await store.dispatch('auth/login', { email: 'employee@acme.test', password: 'x' })

    expect(store.getters['auth/can']('timesheets.view')).toBe(true)
    expect(store.getters['auth/can']('timesheets.review')).toBe(false)
    expect(store.getters['auth/can']('admin.view')).toBe(false)
  })

  it('clears the session on logout', async () => {
    authApi.login.mockResolvedValue({ token: 't', user: { id: 1, role: 'Admin' } })
    const store = makeStore()
    await store.dispatch('auth/login', { email: 'admin@acme.test', password: 'x' })
    await store.dispatch('auth/logout')

    expect(store.getters['auth/isAuthenticated']).toBe(false)
    expect(window.localStorage.getItem('payroll.token')).toBeNull()
  })

  it('propagates login errors', async () => {
    authApi.login.mockRejectedValue(Object.assign(new Error('401'), { response: { status: 401 } }))
    const store = makeStore()
    await expect(store.dispatch('auth/login', { email: 'a@b.cd', password: 'bad' })).rejects.toThrow('401')
    expect(store.getters['auth/isAuthenticated']).toBe(false)
  })
})
