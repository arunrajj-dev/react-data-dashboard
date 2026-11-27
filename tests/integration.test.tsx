import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http, delay } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import {
  generateBookings,
  paginate,
  providers,
  summarize,
  trends,
} from '../mock-api/bookingStore'
import { filtersSchema, listSchema, type Status } from '../shared/contracts'
import { bookingOptions, keys, useStatusUpdate } from '../src/api'
import App from '../src/App'
import { money } from '../src/format'
const records = generateBookings(240)
const fixture = records[0]
const params = listSchema.parse({})
const summary = summarize(records)
const listHandler = http.get('*/api/bookings', ({ request }) =>
  HttpResponse.json(
    paginate(
      records,
      listSchema.parse(Object.fromEntries(new URL(request.url).searchParams)),
    ),
  ),
)
const server = setupServer(
  listHandler,
  http.get('*/api/providers', () => HttpResponse.json(providers)),
  http.get('*/api/dashboard/summary', () => HttpResponse.json(summary)),
  http.get('*/api/dashboard/status-distribution', () =>
    HttpResponse.json(summary.counts),
  ),
  http.get('*/api/dashboard/trends', ({ request }) =>
    HttpResponse.json(
      trends(records, Number(new URL(request.url).searchParams.get('range'))),
    ),
  ),
  http.get('*/api/bookings/:id', ({ params }) =>
    HttpResponse.json(records.find((row) => row.id === params.id)),
  ),
)
beforeAll(() => server.listen())
afterEach(() => {
  server.resetHandlers()
  history.replaceState(null, '', '/')
  sessionStorage.clear()
})
afterAll(() => server.close())
function context() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  })
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  }
}
it('renders summary values, charts, labels and a paginated table', async () => {
  render(<App />, { wrapper: context().wrapper })
  expect(screen.getByText('Loading bookings…')).toBeVisible()
  const summaryRegion = screen.getByRole('region', { name: 'Booking summary' })
  expect(
    await within(summaryRegion).findByText(money(summary.revenueMinor)),
  ).toBeVisible()
  expect(
    await screen.findByRole(
      'heading',
      { name: 'Booking activity' },
      { timeout: 5000 },
    ),
  ).toBeVisible()
  expect(
    await screen.findByRole('table', { name: 'Service bookings' }),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
  expect(screen.getByRole('textbox', { name: 'Search bookings' })).toBeVisible()
})
it('handles independent service failures and recovers via retry', async () => {
  server.use(http.get('*/api/bookings', () => HttpResponse.error()))
  render(<App />, { wrapper: context().wrapper })
  const retry = await screen.findByRole('button', { name: 'Retry bookings' })
  expect(await screen.findByText(money(summary.revenueMinor))).toBeVisible()
  server.resetHandlers()
  await userEvent.click(retry)
  expect(
    await screen.findByRole('table', { name: 'Service bookings' }),
  ).toBeVisible()
})
it('keeps other sections usable when the trend API fails', async () => {
  server.use(
    http.get(
      '*/api/dashboard/trends',
      () => new HttpResponse(null, { status: 503 }),
    ),
  )
  render(<App />, { wrapper: context().wrapper })
  expect(
    await screen.findByRole(
      'button',
      { name: 'Retry trend data' },
      { timeout: 5000 },
    ),
  ).toBeVisible()
  expect(
    await screen.findByText('Distribution across matching bookings'),
  ).toBeVisible()
  expect(
    await screen.findByRole('table', { name: 'Service bookings' }),
  ).toBeVisible()
  server.resetHandlers()
  await userEvent.click(
    screen.getByRole('button', { name: 'Retry trend data' }),
  )
  expect(await screen.findByText('View daily figures')).toBeVisible()
})
it('shows an empty result and resets URL search and filters', async () => {
  history.replaceState(null, '', '/?search=none%21')
  render(<App />, { wrapper: context().wrapper })
  expect(
    await screen.findByText('No bookings match these filters.'),
  ).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
  expect(
    await screen.findByRole('table', { name: 'Service bookings' }),
  ).toBeVisible()
  expect(location.search).toBe('')
})
it('deduplicates mounted queries and reuses fresh cache', async () => {
  let calls = 0
  server.use(
    http.get('*/api/bookings', () => {
      calls++
      return HttpResponse.json(paginate(records, params))
    }),
  )
  const { wrapper } = context()
  const mounted = renderHook(
    () => [useQuery(bookingOptions(params)), useQuery(bookingOptions(params))],
    { wrapper },
  )
  await waitFor(() => expect(mounted.result.current[1].isSuccess).toBe(true))
  expect(calls).toBe(1)
  mounted.unmount()
  const again = renderHook(() => useQuery(bookingOptions(params)), { wrapper })
  expect(again.result.current.isSuccess).toBe(true)
  expect(calls).toBe(1)
})
it('aborts an obsolete list request when its key changes', async () => {
  const aborted = vi.fn(),
    started = vi.fn()
  server.use(
    http.get('*/api/bookings', async ({ request }) => {
      if (!new URL(request.url).searchParams.has('search')) {
        request.signal.addEventListener('abort', aborted)
        started()
        await delay(150)
      }
      return HttpResponse.json(paginate(records, params))
    }),
  )
  const { result, rerender } = renderHook(
    ({ search }) => useQuery(bookingOptions({ ...params, search })),
    { initialProps: { search: '' }, wrapper: context().wrapper },
  )
  await waitFor(() => expect(started).toHaveBeenCalledOnce())
  rerender({ search: 'anika' })
  await waitFor(() => expect(aborted).toHaveBeenCalledOnce())
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
})
it.each([true, false])(
  'applies an optimistic status and invalidates queries on success=%s',
  async (success) => {
    const next: Status =
      fixture.status === 'completed' ? 'pending' : 'completed'
    let finish!: () => void
    let started = false
    const gate = new Promise<void>((resolve) => {
      finish = resolve
    })
    server.use(
      http.patch('*/api/bookings/:id', async () => {
        started = true
        await gate
        return success
          ? HttpResponse.json({ ...fixture, status: next })
          : new HttpResponse(null, { status: 503 })
      }),
    )
    const { client, wrapper } = context()
    const detail = keys.detail(fixture.id)
    const list = bookingOptions(params).queryKey
    const metrics = [...keys.dashboard, 'summary', filtersSchema.parse({})]
    client.setQueryData(detail, fixture)
    client.setQueryData(list, paginate(records, params))
    client.setQueryData(metrics, summary)
    const { result } = renderHook(() => useStatusUpdate(fixture.id), {
      wrapper,
    })
    act(() => result.current.mutate(next))
    try {
      await waitFor(() => expect(started).toBe(true))
      expect(client.getQueryData(detail)).toMatchObject({ status: next })
    } finally {
      finish()
    }
    await waitFor(() =>
      expect(result.current.status).toBe(success ? 'success' : 'error'),
    )
    expect(client.getQueryData(detail)).toMatchObject({
      status: success ? next : fixture.status,
    })
    expect(client.getQueryState(list)?.isInvalidated).toBe(true)
    expect(client.getQueryState(metrics)?.isInvalidated).toBe(true)
  },
)
