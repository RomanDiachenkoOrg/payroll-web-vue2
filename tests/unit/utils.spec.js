import { isEmail, isPositiveNumber, isFutureDate, isValidHours } from '@/utils/validators'
import { toCsv } from '@/utils/csv'
import { startOfWeek, weekDays, monthRange, nextPayDate } from '@/utils/date'

describe('validators', () => {
  test('isEmail', () => {
    expect(isEmail('jane.doe@acme.test')).toBe(true)
    expect(isEmail('jane.doe@acme')).toBe(false)
    expect(isEmail('not an email')).toBe(false)
  })

  test('isPositiveNumber', () => {
    expect(isPositiveNumber(1)).toBe(true)
    expect(isPositiveNumber('2500')).toBe(true)
    expect(isPositiveNumber(0)).toBe(false)
    expect(isPositiveNumber(-5)).toBe(false)
    expect(isPositiveNumber('')).toBe(false)
  })

  test('isFutureDate', () => {
    const now = new Date(2025, 5, 15)
    expect(isFutureDate('2027-01-10', now)).toBe(true)
    expect(isFutureDate('2024-03-01', now)).toBe(false)
    expect(isFutureDate('', now)).toBe(false)
  })

  test('isValidHours', () => {
    expect(isValidHours(0)).toBe(true)
    expect(isValidHours(24)).toBe(true)
    expect(isValidHours(24.5)).toBe(false)
    expect(isValidHours(-1)).toBe(false)
  })
})

describe('csv', () => {
  test('escapes commas and quotes', () => {
    const csv = toCsv(
      [{ key: 'name', label: 'Name' }, { key: 'amount', label: 'Amount' }],
      [{ name: 'Doe, "JD" John', amount: 10 }]
    )
    expect(csv).toBe('Name,Amount\r\n"Doe, ""JD"" John",10')
  })

  test('supports computed columns', () => {
    const csv = toCsv([{ key: 'x', label: 'Double', value: r => r.x * 2 }], [{ x: 2 }])
    expect(csv).toBe('Double\r\n4')
  })
})

describe('dates', () => {
  test('startOfWeek returns Monday', () => {
    expect(startOfWeek('2026-11-12')).toBe('2026-11-09')
    expect(startOfWeek('2026-11-15')).toBe('2026-11-09')
    expect(startOfWeek('2026-11-09')).toBe('2026-11-09')
  })

  test('weekDays returns seven consecutive days', () => {
    const days = weekDays('2026-12-28')
    expect(days).toHaveLength(7)
    expect(days[6]).toBe('2027-01-03')
  })

  test('monthRange handles month lengths', () => {
    expect(monthRange(2026, 2)).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(monthRange(2028, 2).end).toBe('2028-02-29')
  })

  test('nextPayDate rolls to next month after pay day', () => {
    expect(nextPayDate(28, new Date(2026, 10, 10))).toBe('2026-11-28')
    expect(nextPayDate(28, new Date(2026, 10, 29))).toBe('2026-12-28')
    expect(nextPayDate(31, new Date(2026, 1, 3))).toBe('2026-02-28')
  })
})
