function escapeCell (value) {
  if (value === null || value === undefined) return ''
  const s = String(value)
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

/**
 * Builds CSV text.
 * @param {Array<{key:string,label:string,value?:Function}>} columns
 * @param {Array<Object>} rows
 */
export function toCsv (columns, rows) {
  const header = columns.map(c => escapeCell(c.label)).join(',')
  const lines = rows.map(r => columns.map(c => escapeCell(typeof c.value === 'function' ? c.value(r) : r[c.key])).join(','))
  return [header].concat(lines).join('\r\n')
}

export function downloadCsv (filename, csv) {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
