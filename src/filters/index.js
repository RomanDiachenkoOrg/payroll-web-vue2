import { formatMoney, formatNumber } from '@/utils/money'
import { formatDate, formatDateTime } from '@/utils/date'

export default {
  money: formatMoney,
  number: formatNumber,
  date: formatDate,
  datetime: formatDateTime,
  percent (value) {
    if (value === null || value === undefined) return '-'
    return `${(Number(value) * 100).toFixed(1).replace(/\.0$/, '')}%`
  }
}
