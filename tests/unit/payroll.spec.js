import {
  round2,
  splitWeek,
  incomeTax,
  calculatePayslip,
  hoursForTimesheets,
  sumPayslips
} from '@/utils/payroll'

function week (hours) {
  return { entries: hours.map((h, i) => ({ date: `2026-10-0${i + 5}`, hours: h })) }
}

describe('payroll calculations', () => {
  test('round2 rounds half up', () => {
    expect(round2(1.005)).toBe(1.01)
    expect(round2(2.344)).toBe(2.34)
    expect(round2(-1.005)).toBe(-1.01)
  })

  test('splitWeek puts hours above 40 into overtime', () => {
    expect(splitWeek(38)).toEqual({ regular: 38, overtime: 0 })
    expect(splitWeek(46)).toEqual({ regular: 40, overtime: 6 })
  })

  test('hoursForTimesheets sums regular and overtime across weeks', () => {
    const result = hoursForTimesheets([week([8, 8, 8, 8, 8, 0, 0]), week([10, 10, 10, 10, 4, 0, 0])])
    expect(result).toEqual({ regular: 80, overtime: 4 })
  })

  test('incomeTax is progressive', () => {
    expect(incomeTax(800)).toBe(0)
    expect(incomeTax(1000)).toBe(0)
    expect(incomeTax(2000)).toBe(150)
    expect(incomeTax(4000)).toBe(450)
    expect(incomeTax(6000)).toBe(950)
  })

  test('salaried employee payslip', () => {
    const emp = { payType: 'Salaried', annualSalary: 60000, pensionOptIn: true, deductions: [{ amount: 120 }] }
    const slip = calculatePayslip(emp)
    expect(slip.gross).toBe(5000)
    expect(slip.tax).toBe(700) // 3000 * 15% + 1000 * 25%
    expect(slip.social).toBe(250)
    expect(slip.pension).toBe(150)
    expect(slip.otherDeductions).toBe(120)
    expect(slip.net).toBe(3780)
  })

  test('hourly employee payslip pays overtime at 1.5x', () => {
    const emp = { payType: 'Hourly', hourlyRate: 20, pensionOptIn: false, deductions: [] }
    const slip = calculatePayslip(emp, [week([9, 9, 9, 9, 9, 0, 0])])
    expect(slip.regularHours).toBe(40)
    expect(slip.overtimeHours).toBe(5)
    expect(slip.gross).toBe(950)
    expect(slip.tax).toBe(0)
    expect(slip.pension).toBe(0)
    expect(slip.net).toBe(902.5)
  })

  test('sumPayslips totals every amount column', () => {
    const totals = sumPayslips([
      { gross: 100.1, tax: 0, social: 5.01, pension: 0, otherDeductions: 0, net: 95.09 },
      { gross: 200.2, tax: 10, social: 10.01, pension: 6.01, otherDeductions: 15, net: 159.18 }
    ])
    expect(totals).toEqual({ gross: 300.3, tax: 10, social: 15.02, pension: 6.01, otherDeductions: 15, net: 254.27 })
  })
})
