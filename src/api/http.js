import axios from 'axios'
import EventBus from '@/utils/eventBus'

export const TOKEN_KEY = 'payroll.token'

const http = axios.create({
  baseURL: process.env.VUE_APP_API_URL || '/api',
  timeout: 15000
})

http.interceptors.request.use(config => {
  const token = window.localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  response => response,
  error => {
    const status = error.response && error.response.status
    const url = (error.config && error.config.url) || ''
    if (status === 401 && !url.includes('/auth/login')) {
      EventBus.$emit('session-expired')
    }
    const message = (error.response && error.response.data && error.response.data.message) ||
      error.message || 'Request failed'
    error.userMessage = message
    return Promise.reject(error)
  }
)

/** Runs a list request and returns { items, total } using json-server's X-Total-Count. */
export function listWithTotal (url, params) {
  return http.get(url, { params }).then(res => ({
    items: res.data,
    total: Number(res.headers['x-total-count'] || res.data.length)
  }))
}

/** Extra headers that describe an action for the audit trail. */
export function auditHeaders (action, details) {
  return { headers: { 'X-Audit-Action': action, 'X-Audit-Details': details } }
}

export default http
