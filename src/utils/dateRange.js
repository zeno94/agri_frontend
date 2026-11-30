const BUSINESS_TIME_ZONE = 'Asia/Shanghai'
const DEFAULT_RANGE_DAYS = 30

const businessDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function pad(value) {
  return String(value).padStart(2, '0')
}

/**
 * 把日期或 ISO 时间统一成业务时区（Asia/Shanghai）的 YYYY-MM-DD。
 * 纯日期字符串原样返回，避免 new Date('YYYY-MM-DD') 被当成 UTC 零点后偏移一天。
 */
export function businessDate(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const parts = businessDateFormatter.formatToParts(date)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value
  return year && month && day ? `${year}-${month}-${day}` : ''
}

export function todayInBusinessZone() {
  return businessDate(new Date())
}

/** 在 YYYY-MM-DD 上加减天数，使用 UTC 计算，不受浏览器时区和夏令时影响。 */
export function shiftDate(value, days) {
  const date = businessDate(value)
  if (!date) return ''
  const [year, month, day] = date.split('-').map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, day + days))
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

/** 以 endDate 为最后一天，向前取 days 个自然日（含首尾）。 */
export function trailingRange(endDate, days = DEFAULT_RANGE_DAYS) {
  const end = businessDate(endDate) || todayInBusinessZone()
  const start = shiftDate(end, -(Math.max(1, days) - 1))
  return [start, end]
}

export function isCompleteDateRange(range) {
  return Array.isArray(range)
    && range.length === 2
    && Boolean(range[0])
    && Boolean(range[1])
}

export function isReversedDateRange(range) {
  return isCompleteDateRange(range) && range[0] > range[1]
}

export { DEFAULT_RANGE_DAYS }
