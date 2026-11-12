/**
 * Payroll calculation helpers.
 *
 * All amounts are USD. Monthly gross is computed per employee for a pay period,
 * then tax / social / pension / other deductions are applied.
 */

export const DEFAULT_SETTINGS = {
  taxBrackets: [
    { from: 0, to: 1000, rate: 0 },
    { from: 1000, to: 4000, rate: 0.15 },
    { from: 4000, to: null, rate: 0.25 }
  ],
  socialRate: 0.05,
  pensionRate: 0.03,
  overtimeThreshold: 40,
  overtimeMultiplier: 1.5
}

/** Round half-up to 2 decimals. */
export function round2 (value) {
  const n = Number(value) || 0
  const sign = n < 0 ? -1 : 1
  return sign * Math.round((Math.abs(n) + Number.EPSILON) * 100) / 100
}

export function weekHours (timesheet) {
  return (timesheet.entries || []).reduce((sum, e) => sum + (Number(e.hours) || 0), 0)
}

/**
 * Splits weekly hours into regular and overtime hours.
 * Overtime is anything over the weekly threshold (40h by default).
 */
export function splitWeek (totalHours, threshold = DEFAULT_SETTINGS.overtimeThreshold) {
  const overtime = totalHours > threshold ? totalHours - threshold : 0
  return { regular: totalHours - overtime, overtime }
}

export function hoursForTimesheets (timesheets, settings = DEFAULT_SETTINGS) {
  return timesheets.reduce((acc, ts) => {
    const { regular, overtime } = splitWeek(weekHours(ts), settings.overtimeThreshold)
    acc.regular += regular
    acc.overtime += overtime
    return acc
  }, { regular: 0, overtime: 0 })
}

/** Progressive income tax on monthly gross. */
export function incomeTax (gross, brackets = DEFAULT_SETTINGS.taxBrackets) {
  let tax = 0
  const sorted = brackets.slice().sort((a, b) => a.from - b.from)
  for (const b of sorted) {
    if (gross <= b.from) break
    const upper = b.to == null ? gross : Math.min(gross, b.to)
    tax += (upper - b.from) * b.rate
  }
  return round2(tax)
}

export function grossForEmployee (employee, timesheets = [], settings = DEFAULT_SETTINGS) {
  if (employee.payType === 'Hourly') {
    const hours = hoursForTimesheets(timesheets, settings)
    const rate = Number(employee.hourlyRate) || 0
    return {
      regularHours: hours.regular,
      overtimeHours: hours.overtime,
      gross: round2(rate * hours.regular + rate * settings.overtimeMultiplier * hours.overtime)
    }
  }
  return {
    regularHours: 0,
    overtimeHours: 0,
    gross: round2((Number(employee.annualSalary) || 0) / 12)
  }
}

/**
 * Builds a payslip line for one employee.
 * @returns {{gross:number,tax:number,social:number,pension:number,otherDeductions:number,net:number,regularHours:number,overtimeHours:number}}
 */
export function calculatePayslip (employee, timesheets = [], settings = DEFAULT_SETTINGS) {
  const s = Object.assign({}, DEFAULT_SETTINGS, settings)
  const { gross, regularHours, overtimeHours } = grossForEmployee(employee, timesheets, s)
  const tax = incomeTax(gross, s.taxBrackets)
  const social = round2(gross * s.socialRate)
  const pension = employee.pensionOptIn ? round2(gross * s.pensionRate) : 0
  const otherDeductions = round2((employee.deductions || []).reduce((sum, d) => sum + (Number(d.amount) || 0), 0))
  const net = round2(gross - tax - social - pension - otherDeductions)
  return { regularHours, overtimeHours, gross, tax, social, pension, otherDeductions, net }
}

export function sumPayslips (payslips) {
  const keys = ['gross', 'tax', 'social', 'pension', 'otherDeductions', 'net']
  const total = {}
  keys.forEach(k => { total[k] = round2(payslips.reduce((s, p) => s + (Number(p[k]) || 0), 0)) })
  return total
}
