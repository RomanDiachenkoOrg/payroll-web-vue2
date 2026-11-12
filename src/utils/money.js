const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatMoney (value) {
  if (value === null || value === undefined || value === '') return '-'
  return usd.format(Number(value))
}

export function formatNumber (value, digits = 2) {
  if (value === null || value === undefined || value === '') return '-'
  return Number(value).toFixed(digits)
}
