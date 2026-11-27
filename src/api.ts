import { z } from 'zod'
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  bookingSchema,
  countsSchema,
  pageSchema,
  providerSchema,
  queryString,
  summarySchema,
  trendSchema,
  type Booking,
  type Filters,
  type ListParams,
  type Status,
} from '../shared/contracts.ts'
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message)
  }
}
export async function api<T>(
  path: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
  body?: unknown,
) {
  const timeout = AbortSignal.timeout(8000)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
  try {
    const base = new URL(
      (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '') + '/',
      location.origin,
    )
    const response = await fetch(new URL(path, base), {
      signal: combined,
      ...(body === undefined
        ? {}
        : {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }),
    })
    if (!response.ok)
      throw new ApiError(
        response.status === 404
          ? 'This booking is unavailable.'
          : response.status >= 500
            ? 'The service is temporarily unavailable.'
            : 'The service could not accept this request.',
        response.status,
      )
    const bodyData = await response.json().catch((error) => {
      if (combined.aborted) throw error
      return null
    })
    const parsed = schema.safeParse(bodyData)
    if (!parsed.success)
      throw new ApiError('The service returned an unexpected response.', 422)
    return parsed.data
  } catch (error) {
    if (signal?.aborted || error instanceof ApiError) throw error
    throw new ApiError(
      timeout.aborted
        ? 'The request timed out.'
        : 'Unable to reach the booking service.',
    )
  }
}
export const keys = {
  lists: ['bookings', 'list'] as const,
  detail: (id: string) => ['bookings', 'detail', id] as const,
  dashboard: ['dashboard'] as const,
}
export const bookingOptions = (params: ListParams) =>
  queryOptions({
    queryKey: [...keys.lists, params],
    queryFn: ({ signal }) =>
      api('bookings?' + queryString(params), pageSchema, signal),
  })
export const detailOptions = (id: string) =>
  queryOptions({
    queryKey: keys.detail(id),
    queryFn: ({ signal }) => api('bookings/' + id, bookingSchema, signal),
  })
export function useBookings(params: ListParams) {
  return useQuery(bookingOptions(params))
}
export function useBookingDetails(id: string) {
  return useQuery(detailOptions(id))
}
export function useProviders() {
  return useQuery({
    queryKey: ['providers'],
    queryFn: ({ signal }) => api('providers', z.array(providerSchema), signal),
    staleTime: 300_000,
  })
}
export function useSummary(q: Filters) {
  return useQuery({
    queryKey: [...keys.dashboard, 'summary', q],
    queryFn: ({ signal }) =>
      api('dashboard/summary?' + queryString(q), summarySchema, signal),
  })
}
export function useDistribution(q: Filters) {
  return useQuery({
    queryKey: [...keys.dashboard, 'status', q],
    queryFn: ({ signal }) =>
      api(
        'dashboard/status-distribution?' + queryString(q),
        countsSchema,
        signal,
      ),
  })
}
export function useTrends(q: Filters, range: number) {
  return useQuery({
    queryKey: [...keys.dashboard, 'trends', q, range],
    queryFn: ({ signal }) =>
      api(
        'dashboard/trends?' + queryString({ ...q, range }),
        trendSchema,
        signal,
      ),
  })
}
export function useStatusUpdate(id: string) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ['booking-status', id],
    mutationFn: (status: Status) =>
      api('bookings/' + id, bookingSchema, undefined, { status }),
    onMutate: async (status) => {
      await client.cancelQueries({ queryKey: keys.detail(id) })
      const previous = client.getQueryData<Booking>(keys.detail(id))
      if (previous)
        client.setQueryData(keys.detail(id), { ...previous, status })
      return previous
    },
    onError: (_error, _status, previous) => {
      if (previous) client.setQueryData(keys.detail(id), previous)
    },
    onSuccess: (booking) => {
      client.setQueryData(keys.detail(id), booking)
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: keys.lists }),
        client.invalidateQueries({ queryKey: keys.dashboard }),
        client.invalidateQueries({ queryKey: keys.detail(id) }),
      ]),
  })
}
