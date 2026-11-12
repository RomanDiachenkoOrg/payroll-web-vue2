/* eslint-disable no-console */
// Mock REST API for local development (json-server + a little auth glue).
// Data lives in server/db.json, which is created from db.seed.json on first start.
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const jsonServer = require('json-server')

const PORT = Number(process.env.API_PORT) || 3000
const SEED_FILE = path.join(__dirname, 'db.seed.json')
const DB_FILE = path.join(__dirname, 'db.json')

function resetDb () {
  fs.copyFileSync(SEED_FILE, DB_FILE)
  console.log('[api] database initialised from db.seed.json')
}

if (process.argv.includes('--reset-only')) {
  resetDb()
  process.exit(0)
}
if (!fs.existsSync(DB_FILE)) resetDb()

const server = jsonServer.create()
const router = jsonServer.router(DB_FILE)
const db = router.db
const middlewares = jsonServer.defaults({ static: path.join(__dirname, 'static'), logger: process.env.API_LOG !== 'off' })

const tokens = new Map()

function hashPassword (pw) {
  return crypto.createHash('sha256').update('acme:' + pw).digest('hex')
}

function publicUser (u) {
  if (!u) return u
  const { passwordHash, ...rest } = u
  return rest
}

function audit (user, action, entity, entityId, details) {
  const logs = db.get('auditLogs')
  const nextId = (logs.maxBy('id').value() || { id: 0 }).id + 1
  logs.push({
    id: nextId,
    timestamp: new Date().toISOString(),
    user: user ? user.email : 'system',
    action,
    entity,
    entityId: entityId == null ? null : entityId,
    details: details || ''
  }).write()
}

server.use(middlewares)
server.use(jsonServer.bodyParser)

server.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {}
  const user = db.get('users').find(u => u.email.toLowerCase() === String(email || '').toLowerCase()).value()
  if (!user || !user.active || user.passwordHash !== hashPassword(password || '')) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }
  const token = crypto.randomBytes(24).toString('hex')
  tokens.set(token, user.id)
  db.get('users').find({ id: user.id }).assign({ lastLoginAt: new Date().toISOString() }).write()
  audit(user, 'login', 'auth', user.id, 'Signed in')
  res.json({ token, user: publicUser(user) })
})

// Everything else under /api requires a bearer token.
server.use('/api', (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.replace(/^Bearer\s+/i, '')
  const userId = tokens.get(token)
  const user = userId && db.get('users').find({ id: userId }).value()
  if (!user) return res.status(401).json({ message: 'Not authenticated' })
  req.user = user
  next()
})

server.post('/api/auth/logout', (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  tokens.delete(token)
  res.status(204).end()
})

server.get('/api/auth/me', (req, res) => res.json(publicUser(req.user)))

// A department that still has active employees cannot be removed.
server.delete('/api/departments/:id', (req, res, next) => {
  const id = Number(req.params.id)
  const active = db.get('employees').filter({ departmentId: id, status: 'Active' }).size().value()
  if (active > 0) {
    return res.status(409).json({ message: `Department has ${active} active employee(s) and cannot be deleted` })
  }
  next()
})

// Paid pay runs are locked.
server.use('/api/payRuns/:id', (req, res, next) => {
  if (['PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const run = db.get('payRuns').find({ id: Number(req.params.id) }).value()
    if (run && run.status === 'Paid') return res.status(423).json({ message: 'Pay run is paid and locked' })
  }
  next()
})

// Write an audit entry for every successful change.
const AUDITED = ['employees', 'departments', 'salaryHistory', 'timesheets', 'payRuns', 'settings', 'users', 'deductionTypes']
server.use('/api', (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next()
  const [, entity, id] = req.path.split('/')
  if (!AUDITED.includes(entity)) return next()
  res.on('finish', () => {
    if (res.statusCode >= 400) return
    const action = req.get('X-Audit-Action') || { POST: 'create', PUT: 'update', PATCH: 'update', DELETE: 'delete' }[req.method]
    const details = req.get('X-Audit-Details') || `${action} ${entity}${id ? ' #' + id : ''}`
    audit(req.user, action, entity, id ? Number(id) : null, details)
  })
  next()
})

router.render = (req, res) => {
  let data = res.locals.data
  if (req.path.startsWith('/users')) {
    data = Array.isArray(data) ? data.map(publicUser) : publicUser(data)
  }
  res.jsonp(data)
}

server.use(jsonServer.rewriter({ '/api/*': '/$1' }))
server.use(router)

server.listen(PORT, () => {
  console.log(`[api] mock API listening on http://localhost:${PORT}/api`)
})
