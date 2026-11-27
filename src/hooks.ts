import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  dateSchema,
  listSchema,
  pageSizes,
  queryString,
  sortDirection,
  sortField,
  statusSchema,
  type ListParams,
} from '../shared/contracts.ts'
export function useDebounce<T>(value: T, delay: number) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}
const snapshot = () => window.location.search
function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}
export const defaults = listSchema.parse({})
export function parseUrl(search: string): ListParams {
  const p = new URLSearchParams(search)
  const [field, direction] = (p.get('sort') ?? '').split(':')
  const start = dateSchema.safeParse(p.get('startDate')).data
  const end = dateSchema.safeParse(p.get('endDate')).data
  const page = Number(p.get('page'))
  const size = Number(p.get('pageSize'))
  return {
    page: Number.isInteger(page) && page >= 1 && page <= 1_000_000 ? page : 1,
    pageSize: pageSizes.includes(size) ? size : defaults.pageSize,
    search: (p.get('search') ?? '').trim().slice(0, 100),
    status: statusSchema.safeParse(p.get('status')).data,
    providerId: /^p[1-6]$/.test(p.get('providerId') ?? '')
      ? p.get('providerId')!
      : undefined,
    startDate: start,
    endDate: start && end && start > end ? undefined : end,
    sortBy: sortField.safeParse(field).data ?? defaults.sortBy,
    sortOrder: sortDirection.safeParse(direction).data ?? defaults.sortOrder,
  }
}
export function serializeUrl(q: ListParams) {
  const { sortBy, sortOrder, ...params } = q
  return queryString({
    ...params,
    page: q.page === 1 ? undefined : q.page,
    pageSize: q.pageSize === 20 ? undefined : q.pageSize,
    sort:
      sortBy === defaults.sortBy && sortOrder === defaults.sortOrder
        ? undefined
        : sortBy + ':' + sortOrder,
  })
}
export function useUrlQueryState() {
  const value = useSyncExternalStore(subscribe, snapshot)
  const set = useCallback((update: (current: ListParams) => ListParams) => {
    const params = serializeUrl(update(parseUrl(snapshot())))
    const target = params ? '?' + params : ''
    if (target === snapshot()) return
    history.pushState(null, '', location.pathname + target + location.hash)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, [])
  return [parseUrl(value), set] as const
}
export function useBookingFilters() {
  const [params, set] = useUrlQueryState()
  const change = useCallback(
    (patch: Partial<ListParams>) => set((q) => ({ ...q, page: 1, ...patch })),
    [set],
  )
  return { params, change, reset: () => set(() => defaults) }
}
export const ThemeContext = createContext<{
  dark: boolean
  toggle: () => void
} | null>(null)
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('Theme provider is missing.')
  return context
}
