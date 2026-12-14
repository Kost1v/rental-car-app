type DateFormat = 'short' | 'long' | 'numeric'

const dateFormats: Record<DateFormat, Intl.DateTimeFormatOptions> = {
  short: { day: 'numeric', month: 'short', year: 'numeric' },
  long: { day: '2-digit', month: 'long', year: 'numeric' },
  numeric: { day: '2-digit', month: '2-digit', year: 'numeric' },
}

export const formatDate = (value: string, format: DateFormat = 'short'): string => {
  const dateKey = value.slice(0, 10)
  const [year, month, day] = dateKey.split('-').map(Number)
  if (!year || !month || !day) return value

  const date = new Date(year, month - 1, day)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('uk-UA', dateFormats[format]).format(date)
}

export const formatNumber = (value: number, maximumFractionDigits = 2): string =>
  new Intl.NumberFormat('uk-UA', { maximumFractionDigits }).format(value)

export const formatPrice = (value: number | string, currency?: string): string => {
  const numericValue = typeof value === 'number' ? value : Number(value)
  const formattedValue = Number.isFinite(numericValue) ? formatNumber(numericValue) : String(value)
  return currency ? `${formattedValue} ${currency}` : formattedValue
}
