/* eslint-disable no-console */
// Regenerates server/db.seed.json with deterministic demo data.
// Usage: npm run seed:generate
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const OUT = path.join(__dirname, '..', 'server', 'db.seed.json')

function hash (pw) {
  return crypto.createHash('sha256').update('acme:' + pw).digest('hex')
}

function iso (d) {
  return d.toISOString().slice(0, 10)
}

function addDays (dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}

function mondaysOf (year, month) {
  const res = []
  const d = new Date(Date.UTC(year, month - 1, 1))
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1)
  while (d.getUTCMonth() === month - 1) {
    res.push(iso(d))
    d.setUTCDate(d.getUTCDate() + 7)
  }
  return res
}

async function main () {
  const payroll = await import('../src/utils/payroll.js')

  const departments = [
    { id: 1, name: 'Engineering', code: 'ENG', costCenter: 'CC-100', location: 'Austin' },
    { id: 2, name: 'Finance', code: 'FIN', costCenter: 'CC-200', location: 'New York' },
    { id: 3, name: 'Sales', code: 'SAL', costCenter: 'CC-300', location: 'Chicago' },
    { id: 4, name: 'Operations', code: 'OPS', costCenter: 'CC-400', location: 'Dallas' },
    { id: 5, name: 'HR', code: 'HR', costCenter: 'CC-500', location: 'New York' }
  ]

  // [first, last, dept, position, payType, amount, hireDate, status, pension, deductions]
  const raw = [
    ['Olivia', 'Bennett', 1, 'Engineering Manager', 'Salaried', 132000, '2017-03-13', 'Active', true, ['Health insurance']],
    ['Ethan', 'Brooks', 1, 'Senior Software Engineer', 'Salaried', 118000, '2018-06-04', 'Active', true, ['Health insurance', 'Dental']],
    ['Liam', 'Carter', 1, 'QA Technician', 'Hourly', 32.5, '2021-02-15', 'Active', false, ['Health insurance']],
    ['Sophia', 'Diaz', 1, 'Software Engineer', 'Salaried', 96000, '2020-09-21', 'Active', true, []],
    ['Noah', 'Evans', 1, 'DevOps Engineer', 'Salaried', 104000, '2019-11-04', 'Active', false, ['Health insurance']],
    ['Ava', 'Foster', 1, 'Junior Software Engineer', 'Salaried', 72000, '2023-07-10', 'Active', true, ['Parking']],
    ['Mason', 'Gray', 1, 'Software Engineer', 'Salaried', 91000, '2019-01-07', 'Inactive', false, []],
    ['Isabella', 'Hayes', 1, 'UX Designer', 'Salaried', 88000, '2022-04-18', 'Active', true, ['Health insurance']],
    ['James', 'Irwin', 2, 'Finance Manager', 'Salaried', 115000, '2016-08-01', 'Active', true, ['Health insurance', 'Dental']],
    ['Mia', 'Jensen', 2, 'Accountant', 'Salaried', 68000, '2021-05-03', 'Active', true, []],
    ['Lucas', 'Kim', 2, 'Payroll Specialist', 'Salaried', 61000, '2022-10-10', 'Active', false, ['Health insurance']],
    ['Charlotte', 'Lopez', 2, 'Accounts Clerk', 'Hourly', 24, '2024-01-08', 'Active', false, []],
    ['Benjamin', 'Moore', 3, 'Sales Director', 'Salaried', 125000, '2015-04-20', 'Active', true, ['Health insurance', 'Parking']],
    ['Amelia', 'Nguyen', 3, 'Account Executive', 'Salaried', 70000, '2020-02-03', 'Active', true, ['Health insurance']],
    ['Henry', 'Owens', 3, 'Account Executive', 'Salaried', 67000, '2018-09-17', 'Inactive', false, []],
    ['Harper', 'Patel', 3, 'Sales Associate', 'Hourly', 21.75, '2023-03-27', 'Active', false, ['Union dues']],
    ['Alexander', 'Quinn', 3, 'Sales Associate', 'Hourly', 20, '2024-06-03', 'Active', false, []],
    ['Evelyn', 'Reed', 4, 'Operations Manager', 'Salaried', 98000, '2017-11-06', 'Active', true, ['Health insurance']],
    ['Daniel', 'Scott', 4, 'Warehouse Lead', 'Hourly', 27, '2019-05-13', 'Active', true, ['Union dues', 'Health insurance']],
    ['Abigail', 'Turner', 4, 'Warehouse Associate', 'Hourly', 19.5, '2022-08-22', 'Active', false, ['Union dues']],
    ['Michael', 'Underwood', 5, 'HR Director', 'Salaried', 121000, '2016-02-29', 'Active', true, ['Health insurance', 'Dental']],
    ['Emily', 'Vance', 4, 'Logistics Coordinator', 'Hourly', 23, '2021-12-06', 'Inactive', false, []],
    ['Jack', 'Walker', 4, 'Forklift Operator', 'Hourly', 22.25, '2023-10-16', 'Active', false, ['Union dues']],
    ['Ella', 'Young', 5, 'HR Generalist', 'Salaried', 64000, '2022-01-24', 'Active', true, []],
    ['Owen', 'Zimmerman', 5, 'Recruiter', 'Salaried', 59000, '2024-09-09', 'Active', false, ['Parking']]
  ]

  const deductionTypes = [
    { id: 1, name: 'Health insurance', defaultAmount: 120, description: 'Employee share of group health plan' },
    { id: 2, name: 'Dental', defaultAmount: 25, description: 'Dental plan' },
    { id: 3, name: 'Union dues', defaultAmount: 15, description: 'Monthly union membership' },
    { id: 4, name: 'Parking', defaultAmount: 40, description: 'Office parking permit' }
  ]
  const dtByName = Object.fromEntries(deductionTypes.map(d => [d.name, d]))

  const emailOverrides = { 1: 'manager@acme.test', 3: 'employee@acme.test' }
  const employees = raw.map((r, i) => {
    const id = i + 1
    const [firstName, lastName, departmentId, position, payType, amount, hireDate, status, pensionOptIn, deds] = r
    return {
      id,
      employeeNo: 'E' + String(1000 + id),
      firstName,
      lastName,
      email: emailOverrides[id] || `${firstName}.${lastName}@acme.test`.toLowerCase(),
      phone: `+1 555 01${String(id).padStart(2, '0')}`,
      departmentId,
      position,
      payType,
      annualSalary: payType === 'Salaried' ? amount : null,
      hourlyRate: payType === 'Hourly' ? amount : null,
      hireDate,
      status,
      pensionOptIn,
      deductions: deds.map(n => ({ typeId: dtByName[n].id, name: n, amount: dtByName[n].defaultAmount }))
    }
  })

  // Salary history: initial + a raise for most long-tenured employees.
  const salaryHistory = []
  let shId = 1
  employees.forEach(e => {
    const current = e.payType === 'Salaried' ? e.annualSalary : e.hourlyRate
    const hireYear = Number(e.hireDate.slice(0, 4))
    if (hireYear <= 2023) {
      const initial = e.payType === 'Salaried' ? Math.round(current * 0.92 / 500) * 500 : Math.round(current * 0.92 * 4) / 4
      salaryHistory.push({ id: shId++, employeeId: e.id, effectiveDate: e.hireDate, amount: initial, payType: e.payType, reason: 'Hire' })
      salaryHistory.push({ id: shId++, employeeId: e.id, effectiveDate: `${Math.max(hireYear + 1, 2025)}-04-01`, amount: current, payType: e.payType, reason: 'Annual review' })
    } else {
      salaryHistory.push({ id: shId++, employeeId: e.id, effectiveDate: e.hireDate, amount: current, payType: e.payType, reason: 'Hire' })
    }
  })

  // Timesheets for hourly employees.
  const patterns = [
    [8, 8, 8, 8, 8, 0, 0],
    [8, 9, 8, 9, 8, 0, 0],
    [9, 9, 9, 9, 8, 4, 0],
    [8, 8, 8, 8, 6, 0, 0],
    [10, 10, 8, 8, 8, 0, 0]
  ]
  const timesheets = []
  let tsId = 1
  const hourly = employees.filter(e => e.payType === 'Hourly')
  const managerOf = { 1: 'manager@acme.test' }
  const weeks = [...mondaysOf(2026, 9), ...mondaysOf(2026, 10), ...mondaysOf(2026, 11).slice(0, 2)]
  hourly.forEach((e, ei) => {
    weeks.forEach((weekStart, wi) => {
      if (e.status === 'Inactive' && weekStart > '2026-09-14') return
      const pattern = patterns[(ei + wi) % patterns.length]
      const entries = pattern.map((h, di) => ({ date: addDays(weekStart, di), hours: h }))
      let status = 'Approved'
      let rejectReason = null
      if (weekStart >= '2026-11-01') {
        const k = (ei + wi) % 4
        status = ['Submitted', 'Draft', 'Submitted', 'Rejected'][k]
        if (status === 'Rejected') rejectReason = 'Friday hours do not match the shift roster'
      }
      timesheets.push({
        id: tsId++,
        employeeId: e.id,
        weekStart,
        entries,
        status,
        rejectReason,
        notes: '',
        submittedAt: status === 'Draft' ? null : addDays(weekStart, 6) + 'T17:00:00Z',
        reviewedBy: status === 'Approved' || status === 'Rejected' ? (managerOf[e.departmentId] || 'admin@acme.test') : null
      })
    })
  })

  const settings = {
    companyName: 'Acme Corp',
    currency: 'USD',
    payDay: 28,
    taxBrackets: payroll.DEFAULT_SETTINGS.taxBrackets,
    socialRate: payroll.DEFAULT_SETTINGS.socialRate,
    pensionRate: payroll.DEFAULT_SETTINGS.pensionRate,
    overtimeThreshold: payroll.DEFAULT_SETTINGS.overtimeThreshold,
    overtimeMultiplier: payroll.DEFAULT_SETTINGS.overtimeMultiplier
  }

  const payRuns = [
    { id: 1, name: 'September 2026', periodStart: '2026-09-01', periodEnd: '2026-09-30', payDate: '2026-09-28', status: 'Paid', createdBy: 'admin@acme.test', createdAt: '2026-09-21T09:12:00Z', calculatedAt: '2026-09-22T10:00:00Z', approvedAt: '2026-09-24T15:30:00Z', paidAt: '2026-09-28T08:00:00Z' },
    { id: 2, name: 'October 2026', periodStart: '2026-10-01', periodEnd: '2026-10-31', payDate: '2026-10-28', status: 'Paid', createdBy: 'admin@acme.test', createdAt: '2026-10-20T09:05:00Z', calculatedAt: '2026-10-21T11:40:00Z', approvedAt: '2026-10-23T14:10:00Z', paidAt: '2026-10-28T08:00:00Z' },
    { id: 3, name: 'November 2026', periodStart: '2026-11-01', periodEnd: '2026-11-30', payDate: '2026-11-27', status: 'Draft', createdBy: 'admin@acme.test', createdAt: '2026-11-09T08:45:00Z', calculatedAt: null, approvedAt: null, paidAt: null }
  ]

  const payslips = []
  let psId = 1
  payRuns.filter(r => r.status === 'Paid').forEach(run => {
    let total = 0
    employees
      .filter(e => e.status === 'Active' || timesheets.some(t => t.employeeId === e.id && t.weekStart >= run.periodStart && t.weekStart <= run.periodEnd))
      .filter(e => e.status === 'Active' || e.payType === 'Hourly')
      .forEach(e => {
        const ts = timesheets.filter(t => t.employeeId === e.id && t.status === 'Approved' && t.weekStart >= run.periodStart && t.weekStart <= run.periodEnd)
        const calc = payroll.calculatePayslip(e, ts, settings)
        if (calc.gross <= 0) return
        total += calc.net
        payslips.push(Object.assign({
          id: psId++,
          payRunId: run.id,
          employeeId: e.id,
          employeeName: `${e.firstName} ${e.lastName}`,
          employeeNo: e.employeeNo,
          departmentId: e.departmentId,
          payType: e.payType
        }, calc))
      })
    run.totalNet = payroll.round2(total)
  })
  payRuns[2].totalNet = 0

  const users = [
    { id: 1, email: 'admin@acme.test', name: 'Michael Underwood', role: 'Admin', employeeId: 21, departmentId: 5, active: true, passwordHash: hash('Passw0rd!'), lastLoginAt: '2026-11-10T08:02:00Z' },
    { id: 2, email: 'manager@acme.test', name: 'Olivia Bennett', role: 'Manager', employeeId: 1, departmentId: 1, active: true, passwordHash: hash('Passw0rd!'), lastLoginAt: '2026-11-09T16:44:00Z' },
    { id: 3, email: 'employee@acme.test', name: 'Liam Carter', role: 'Employee', employeeId: 3, departmentId: 1, active: true, passwordHash: hash('Passw0rd!'), lastLoginAt: '2026-11-07T17:21:00Z' },
    { id: 4, email: 'evelyn.reed@acme.test', name: 'Evelyn Reed', role: 'Manager', employeeId: 18, departmentId: 4, active: true, passwordHash: hash('Passw0rd!'), lastLoginAt: '2026-11-06T09:10:00Z' },
    { id: 5, email: 'lucas.kim@acme.test', name: 'Lucas Kim', role: 'Admin', employeeId: 11, departmentId: 2, active: true, passwordHash: hash('Passw0rd!'), lastLoginAt: null },
    { id: 6, email: 'mason.gray@acme.test', name: 'Mason Gray', role: 'Employee', employeeId: 7, departmentId: 1, active: false, passwordHash: hash('Passw0rd!'), lastLoginAt: '2025-12-19T12:00:00Z' }
  ]

  const auditLogs = [
    ['2026-09-21T09:12:00Z', 'admin@acme.test', 'create', 'payRuns', 1, 'Created pay run September 2026'],
    ['2026-09-22T10:00:00Z', 'admin@acme.test', 'calculate', 'payRuns', 1, 'Calculated 23 payslips'],
    ['2026-09-24T15:30:00Z', 'admin@acme.test', 'approve', 'payRuns', 1, 'Approved pay run'],
    ['2026-09-28T08:00:00Z', 'admin@acme.test', 'paid', 'payRuns', 1, 'Marked as paid'],
    ['2026-10-02T11:20:00Z', 'manager@acme.test', 'approve', 'timesheets', 4, 'Approved timesheet'],
    ['2026-10-14T13:05:00Z', 'admin@acme.test', 'update', 'employees', 6, 'Updated employee Ava Foster'],
    ['2026-10-20T09:05:00Z', 'admin@acme.test', 'create', 'payRuns', 2, 'Created pay run October 2026'],
    ['2026-10-21T11:40:00Z', 'admin@acme.test', 'calculate', 'payRuns', 2, 'Calculated payslips'],
    ['2026-10-23T14:10:00Z', 'admin@acme.test', 'approve', 'payRuns', 2, 'Approved pay run'],
    ['2026-10-28T08:00:00Z', 'admin@acme.test', 'paid', 'payRuns', 2, 'Marked as paid'],
    ['2026-11-03T10:15:00Z', 'admin@acme.test', 'update', 'settings', 1, 'Updated tax settings'],
    ['2026-11-07T17:21:00Z', 'employee@acme.test', 'login', 'auth', 3, 'Signed in'],
    ['2026-11-09T08:45:00Z', 'admin@acme.test', 'create', 'payRuns', 3, 'Created pay run November 2026'],
    ['2026-11-09T16:44:00Z', 'manager@acme.test', 'reject', 'timesheets', 0, 'Rejected timesheet'],
    ['2026-11-10T08:02:00Z', 'admin@acme.test', 'login', 'auth', 1, 'Signed in']
  ].map((a, i) => ({ id: i + 1, timestamp: a[0], user: a[1], action: a[2], entity: a[3], entityId: a[4], details: a[5] }))

  const db = { departments, employees, salaryHistory, deductionTypes, timesheets, payRuns, payslips, users, auditLogs, settings }
  fs.writeFileSync(OUT, JSON.stringify(db, null, 2) + '\n')
  console.log(`Wrote ${OUT}: ${employees.length} employees, ${timesheets.length} timesheets, ${payslips.length} payslips`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
