import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import {
  filtersSchema,
  listSchema,
  patchSchema,
  rangeSchema,
} from '../shared/contracts.ts'
import {
  generateBookings,
  filterBookings,
  paginate,
  providers,
  summarize,
  trends,
} from './bookingStore.ts'
const rows = generateBookings()
const byId = new Map(rows.map((row, index) => [row.id, index]))
const serve = process.argv.includes('--serve')
const port = Number(process.env.PORT ?? (serve ? 4173 : 4174))
const dist = resolve('dist')
const media: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
}
createServer(async (req, res) => {
  const json = (code: number, body: unknown) => {
    if (!res.destroyed) {
      res.writeHead(code, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      })
      res.end(JSON.stringify(body))
    }
  }
  const fail = (code: number, message: string) =>
    json(code, { error: { message } })
  try {
    const url = new URL(req.url ?? '/', 'http://localhost')
    const path = url.pathname
    if (!path.startsWith('/api/')) {
      if (!serve || req.method !== 'GET')
        return fail(404, 'Resource not found.')
      const candidate = resolve(dist, '.' + decodeURIComponent(path))
      if (candidate !== dist && !candidate.startsWith(dist + sep))
        return fail(404, 'Resource not found.')
      const file = extname(candidate) ? candidate : resolve(dist, 'index.html')
      const content = await readFile(file).catch(() => null)
      if (!content) return fail(404, 'Resource not found.')
      res.writeHead(200, {
        'Content-Type': media[extname(file)] ?? 'application/octet-stream',
      })
      res.end(content)
      return
    }
    const q = Object.fromEntries(url.searchParams)
    if (url.searchParams.size !== Object.keys(q).length)
      return fail(400, 'Query parameters must appear only once.')
    const id = /^\/api\/bookings\/(b\d+)$/.exec(path)?.[1]
    if (id) {
      if (url.searchParams.size)
        return fail(400, 'Unexpected booking parameters.')
      const index = byId.get(id)
      if (index === undefined) return fail(404, 'Booking not found.')
      if (req.method === 'GET') return json(200, rows[index])
      if (req.method !== 'PATCH') return fail(405, 'Method not allowed.')
      let raw = ''
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        raw += String(chunk)
        if (raw.length > 4096) {
          req.resume()
          return fail(413, 'Request body is too large.')
        }
      }
      let input: unknown
      try {
        input = JSON.parse(raw)
      } catch {
        return fail(400, 'Invalid JSON.')
      }
      const patch = patchSchema.safeParse(input)
      if (!patch.success) return fail(400, 'Choose a valid booking status.')
      if (req.aborted || res.destroyed) return
      rows[index] = { ...rows[index], status: patch.data.status }
      return json(200, rows[index])
    }
    if (req.method !== 'GET') return fail(405, 'Method not allowed.')
    if (path === '/api/providers')
      return url.searchParams.size
        ? fail(400, 'Unexpected provider parameters.')
        : json(200, providers)
    if (path === '/api/bookings') {
      const result = listSchema.safeParse(q)
      return result.success
        ? json(200, paginate(rows, result.data))
        : fail(400, 'Invalid booking filters or pagination.')
    }
    if (
      ![
        '/api/dashboard/summary',
        '/api/dashboard/status-distribution',
        '/api/dashboard/trends',
      ].includes(path)
    )
      return fail(404, 'Resource not found.')
    const { range: rangeParam, ...trendFilters } = q
    const filters = filtersSchema.safeParse(
      path === '/api/dashboard/trends' ? trendFilters : q,
    )
    if (!filters.success) return fail(400, 'Invalid dashboard filters.')
    const filtered = filterBookings(rows, filters.data)
    if (path === '/api/dashboard/summary') return json(200, summarize(filtered))
    if (path === '/api/dashboard/status-distribution')
      return json(200, summarize(filtered).counts)
    if (path === '/api/dashboard/trends') {
      const range = rangeSchema.safeParse(rangeParam)
      return range.success
        ? json(200, trends(filtered, range.data, filters.data.endDate))
        : fail(400, 'Invalid trend range.')
    }
    return fail(404, 'Resource not found.')
  } catch {
    return fail(500, 'The fixture service could not complete the request.')
  }
}).listen(port, '127.0.0.1', () =>
  console.log('Service Ledger listening at http://127.0.0.1:' + port),
)
