// Validators shared by Element UI form rules.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isEmail (value) {
  return EMAIL_RE.test(String(value || '').trim())
}

export function isPositiveNumber (value) {
  const n = Number(value)
  return value !== '' && value !== null && value !== undefined && !Number.isNaN(n) && n > 0
}

export function isFutureDate (value, now = new Date()) {
  if (!value) return false
  const d = new Date(value)
  return d.getFullYear() > now.getFullYear()
}

export function isValidHours (value) {
  const n = Number(value)
  return value !== '' && value !== null && !Number.isNaN(n) && n >= 0 && n <= 24
}

// Element UI rule factories -------------------------------------------------

export const required = (message = 'This field is required', trigger = 'blur') =>
  ({ required: true, message, trigger })

export const emailRule = () => ({
  trigger: 'blur',
  validator: (rule, value, cb) => (value && !isEmail(value) ? cb(new Error('Please enter a valid email address')) : cb())
})

export const positiveRule = (label = 'Value') => ({
  trigger: 'blur',
  validator: (rule, value, cb) => (isPositiveNumber(value) ? cb() : cb(new Error(`${label} must be greater than 0`)))
})

export const notFutureRule = () => ({
  trigger: 'change',
  validator: (rule, value, cb) => (isFutureDate(value) ? cb(new Error('Hire date cannot be in the future')) : cb())
})
