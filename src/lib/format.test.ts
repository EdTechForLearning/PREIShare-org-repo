import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney } from './format'

describe('formatMoney', () => {
  it('formats whole dollars with a symbol and thousands separators', () => {
    expect(formatMoney(4250000, 'USD')).toBe('$4,250,000')
  })

  it('uses the listing currency, not an assumed one', () => {
    expect(formatMoney(1000, 'EUR')).toBe('€1,000')
    expect(formatMoney(1000, 'GBP')).toBe('£1,000')
  })

  it('drops cents', () => {
    expect(formatMoney(1999.6, 'USD')).toBe('$2,000')
  })
})

describe('formatDate', () => {
  it('shows a date-only string as that same day', () => {
    expect(formatDate('2026-09-28')).toBe('Sep 28, 2026')
  })

  it('does not slip back a day for the first of a month', () => {
    expect(formatDate('2026-01-01')).toBe('Jan 1, 2026')
  })
})
