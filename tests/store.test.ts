import { describe, expect, it } from 'vitest'
import {
  generateBookings,
  filterBookings,
  paginate,
  summarize,
  trends,
} from '../mock-api/bookingStore.ts'
import { listSchema, queryString } from '../shared/contracts'
import { parseUrl, serializeUrl } from '../src/hooks'
import { money, number, formatDate } from '../src/format'
const rows = generateBookings()
describe('fixture contract', () => {
  it('creates deterministic bookings with all providers and statuses', () => {
    expect(generateBookings()).toEqual(rows)
    expect(new Set(rows.map((row) => row.status)).size).toBe(5)
    expect(new Set(rows.map((row) => row.providerId)).size).toBe(6)
  })
  it('combines search, status, provider and inclusive dates before counting and slicing', () => {
    const row = rows[0]
    const p = listSchema.parse({
      search: ' ' + row.customerName.split(' ')[0].toLowerCase() + ' ',
      status: row.status,
      providerId: row.providerId,
      startDate: row.scheduledDate,
      endDate: row.scheduledDate,
      pageSize: 10,
    })
    const result = paginate(rows, p)
    expect(result.data).toContainEqual(row)
    expect(result.pagination.total).toBe(filterBookings(rows, p).length)
    expect(result.data.length).toBeLessThanOrEqual(10)
  })
  it.each(['asc', 'desc'] as const)(
    'sorts amounts %s across page boundaries with a stable tie-breaker',
    (sortOrder) => {
      const p = listSchema.parse({
        sortBy: 'amountMinor',
        sortOrder,
        pageSize: 10,
      })
      const first = paginate(rows, p).data
      const second = paginate([...rows].reverse(), { ...p, page: 2 }).data
      expect(new Set([...first, ...second].map((row) => row.id)).size).toBe(20)
      const amounts = [...first, ...second].map((r) => r.amountMinor)
      expect(amounts).toEqual(
        amounts.toSorted((a, b) => (sortOrder === 'asc' ? a - b : b - a)),
      )
      expect(first).toEqual(paginate([...rows].reverse(), p).data)
    },
  )
  it('returns metadata for empty and out-of-range pages', () => {
    expect(paginate(rows, listSchema.parse({ page: 501 }))).toMatchObject({
      data: [],
      pagination: { total: 10000, totalPages: 500 },
    })
    expect(
      paginate(rows, listSchema.parse({ search: 'unmatchable' })).pagination
        .totalPages,
    ).toBe(0)
  })
  it('derives totals, value and timeline revenue from fixture records', () => {
    const s = summarize(rows)
    expect(s.revenueMinor).toBe(
      rows
        .filter((r) => r.status === 'completed')
        .reduce((acc, r) => acc + r.amountMinor, 0),
    )
    expect(s.averageMinor).toBe(
      Math.round(rows.reduce((acc, r) => acc + r.amountMinor, 0) / 10000),
    )
    expect(s.providers.reduce((acc, p) => acc + p.total, 0)).toBe(s.total)
    expect(trends(rows, 30)).toHaveLength(30)
    expect(trends(rows, 7, rows[0].scheduledDate).at(-1)?.count).toBe(
      rows.filter((r) => r.scheduledDate === rows[0].scheduledDate).length,
    )
  })
  it.each([
    { page: 0 },
    { pageSize: 30 },
    { status: 'deleted' },
    { startDate: '2026-02-30' },
    { startDate: '2026-04-01', endDate: '2026-03-01' },
  ])('rejects invalid input %o', (value) =>
    expect(listSchema.safeParse(value).success).toBe(false),
  )
})
describe('URL and formatting', () => {
  it('normalizes invalid values independently', () => {
    expect(
      parseUrl(
        '?page=NaN&pageSize=123&search=+A+&status=abc&providerId=p9&startDate=2026-11-20&endDate=2026-11-01',
      ),
    ).toMatchObject({
      page: 1,
      pageSize: 20,
      search: 'A',
      status: undefined,
      providerId: undefined,
      startDate: '2026-11-20',
      endDate: undefined,
    })
  })
  it('round-trips a shareable URL and encodes API sort parameters', () => {
    const params = parseUrl(
      '?page=2&pageSize=50&search=A%26B&status=confirmed&sort=amountMinor:asc',
    )
    expect(parseUrl(serializeUrl(params))).toEqual(params)
    expect(new URLSearchParams(queryString(params)).get('sortBy')).toBe(
      'amountMinor',
    )
    expect(serializeUrl(parseUrl(''))).toBe('')
  })
  it('formats INR minor units, Indian grouping and UTC dates', () => {
    expect(money(123450)).toBe('₹1,234.5')
    expect(number(1000000)).toBe('10,00,000')
    expect(formatDate('2026-11-28')).toBe('28 Nov 2026')
  })
})
