import {
  statuses,
  type Booking,
  type Filters,
  type ListParams,
  type Technician,
} from '../shared/contracts.ts'
const day = 86_400_000
export const anchor = Date.UTC(2026, 10, 28)
export const isoDay = (time: number) =>
  new Date(time).toISOString().slice(0, 10)
export const providers = [
  'Apex Auto Care',
  'Metro Motorworks',
  'Precision Garage',
  'Northstar Service',
  'Torque Works',
  'Parkside Auto',
].map((name, i) => ({
  id: 'p' + (i + 1),
  name,
  city: ['Bengaluru', 'Mumbai', 'Chennai', 'Hyderabad', 'Pune', 'Delhi'][i],
  status: 'active' as const,
}))
export const technicians: Technician[] = providers.flatMap((p, i) =>
  ['Aarav', 'Diya', 'Kabir'].map((name, j) => ({
    id: 't' + (i * 3 + j + 1),
    name: name + ' ' + ['Shah', 'Rao', 'Mehta', 'Iyer', 'Patel', 'Singh'][i],
    providerId: p.id,
    status: 'active',
  })),
)
const services = [
  'General service',
  'Oil and filter change',
  'Brake inspection',
  'Wheel alignment',
  'AC service',
  'Engine diagnostics',
]
export function generateBookings(count = 10000): Booking[] {
  let seed = 927463
  const next = (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * max)
  }
  return Array.from({ length: count }, (_, i) => {
    const p = providers[next(providers.length)]
    const date = anchor - next(180) * day
    return {
      id: 'b' + (i + 1),
      bookingNumber: 'SL-' + String(10001 + i),
      customerName:
        ['Anika', 'Rohan', 'Maya', 'Ishaan', 'Tara', 'Arjun', 'Leena'][
          next(7)
        ] +
        ' ' +
        ['Kapoor', 'Nair', 'Reddy', 'Das', 'Verma', 'Menon', 'Joshi'][next(7)],
      providerId: p.id,
      providerName: p.name,
      technicianName:
        technicians[(Number(p.id.slice(1)) - 1) * 3 + next(3)].name,
      serviceType: services[next(services.length)],
      scheduledDate: isoDay(date),
      status: statuses[[0, 1, 1, 2, 3, 3, 3, 3, 4][next(9)]],
      amountMinor: (1200 + next(12500)) * 100,
      currency: 'INR',
      createdAt: new Date(date - (1 + next(14)) * day).toISOString(),
    }
  })
}
export function filterBookings(rows: Booking[], q: Filters) {
  const search = q.search.toLowerCase()
  return rows.filter(
    (b) =>
      (!q.status || b.status === q.status) &&
      (!q.providerId || b.providerId === q.providerId) &&
      (!q.startDate || b.scheduledDate >= q.startDate) &&
      (!q.endDate || b.scheduledDate <= q.endDate) &&
      (!search ||
        b.bookingNumber.toLowerCase().includes(search) ||
        b.customerName.toLowerCase().includes(search)),
  )
}
export function paginate(rows: Booking[], q: ListParams) {
  const filtered = filterBookings(rows, q).sort((a, b) => {
    const left = a[q.sortBy],
      right = b[q.sortBy]
    return (
      (left < right ? -1 : left > right ? 1 : 0) *
        (q.sortOrder === 'asc' ? 1 : -1) || a.id.localeCompare(b.id)
    )
  })
  const total = filtered.length,
    offset = (q.page - 1) * q.pageSize
  return {
    data: filtered.slice(offset, offset + q.pageSize),
    pagination: {
      page: q.page,
      pageSize: q.pageSize,
      total,
      totalPages: Math.ceil(total / q.pageSize),
    },
  }
}
export function summarize(rows: Booking[]) {
  const counts = {
    pending: 0,
    confirmed: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
  }
  const performance = providers.map((p) => ({
    name: p.name,
    total: 0,
    revenueMinor: 0,
  }))
  let revenueMinor = 0,
    amount = 0
  for (const b of rows) {
    const p = performance[Number(b.providerId.slice(1)) - 1]
    counts[b.status]++
    amount += b.amountMinor
    p.total++
    if (b.status === 'completed') {
      revenueMinor += b.amountMinor
      p.revenueMinor += b.amountMinor
    }
  }
  return {
    total: rows.length,
    counts,
    revenueMinor,
    averageMinor: rows.length ? Math.round(amount / rows.length) : 0,
    providers: performance,
  }
}
export function trends(rows: Booking[], range: number, end = isoDay(anchor)) {
  const last = Date.parse(end)
  const buckets = Array.from({ length: range }, (_, i) => ({
    date: isoDay(last - (range - 1 - i) * day),
    count: 0,
    revenueMinor: 0,
  }))
  const byDate = new Map(buckets.map((b) => [b.date, b]))
  for (const row of rows) {
    const bucket = byDate.get(row.scheduledDate)
    if (bucket) {
      bucket.count++
      if (row.status === 'completed') bucket.revenueMinor += row.amountMinor
    }
  }
  return buckets
}
