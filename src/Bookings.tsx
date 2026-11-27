import { useCallback, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Search,
} from 'lucide-react'
import {
  createColumnHelper,
  flexRender,
  tableFeatures,
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  rowPaginationFeature,
  useTable,
  type ColumnVisibilityState,
  type RowData,
  type TableFeatures,
  type RowSelectionState,
} from '@tanstack/react-table'
import {
  labels,
  pageSizes,
  statuses,
  type Booking,
  type ListParams,
} from '../shared/contracts'
import { useBookings, useProviders } from './api'
import { BookingDetails } from './BookingDetails'
import { Feedback } from './Feedback'
import { formatDate, money, number } from './format'
import { useDebounce } from './hooks'
const features = tableFeatures({
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  rowPaginationFeature,
})
const helper = createColumnHelper<typeof features, Booking>()
const columns = helper.columns([
  helper.display({
    id: 'select',
    header: ({ table }) => (
      <input
        type="checkbox"
        aria-label="Select current page"
        checked={table.getIsAllPageRowsSelected()}
        onChange={table.getToggleAllPageRowsSelectedHandler()}
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        aria-label={'Select ' + row.original.bookingNumber}
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
      />
    ),
    enableHiding: false,
  }),
  helper.accessor('bookingNumber', {
    header: 'Booking',
    enableHiding: false,
    enableSorting: false,
    cell: (info) => (
      <button
        className="booking-link"
        onClick={() => info.table.options.meta?.open?.(info.row.id)}
      >
        {info.getValue()}
      </button>
    ),
  }),
  helper.accessor('customerName', { header: 'Customer', enableSorting: false }),
  helper.accessor('providerName', { header: 'Provider', enableSorting: false }),
  helper.accessor('serviceType', { header: 'Service', enableSorting: false }),
  helper.accessor('scheduledDate', {
    header: 'Scheduled',
    cell: (info) => formatDate(info.getValue()),
  }),
  helper.accessor('status', {
    header: 'Status',
    cell: (info) => (
      <span className={'badge ' + info.getValue()}>
        {labels[info.getValue()]}
      </span>
    ),
  }),
  helper.accessor('amountMinor', {
    header: 'Amount',
    cell: (info) => money(info.getValue()),
  }),
])
declare module '@tanstack/react-table' {
  interface TableMeta<TFeatures extends TableFeatures, TData extends RowData> {
    open?: TFeatures extends typeof features
      ? (id: TData extends Booking ? string : never) => void
      : never
  }
}
const noRows: Booking[] = []
type Props = {
  params: ListParams
  change: (patch: Partial<ListParams>) => void
  reset: () => void
}
function SearchField({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [committed, setCommitted] = useState(value)
  if (committed !== value) {
    setCommitted(value)
    if (draft.trim() !== value) setDraft(value)
  }
  const search = useDebounce(draft, 350)
  useEffect(() => {
    if (search === draft && search.trim() !== value) onChange(search.trim())
  }, [search, draft, value, onChange])
  return (
    <label className="search-field">
      <span>Search bookings</span>
      <span className="search-input">
        <Search size={16} />
        <input
          id="booking-search"
          aria-label="Search bookings"
          value={draft}
          maxLength={100}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Booking number or customer"
        />
      </span>
    </label>
  )
}
export function Bookings({ params, change, reset }: Props) {
  const query = useBookings(params)
  const providers = useProviders()
  const [selected, setSelected] = useState<RowSelectionState>({})
  const [visible, setVisible] = useState<ColumnVisibilityState>({
    serviceType: false,
  })
  const [detail, setDetail] = useState<string>()
  const [searchReset, setSearchReset] = useState(0)
  const onSearch = useCallback((search: string) => change({ search }), [change])
  const page = query.data?.pagination
  const table = useTable({
    features,
    data: query.data?.data ?? noRows,
    columns,
    rowCount: page?.total,
    getRowId: (row) => row.id,
    state: {
      rowSelection: selected,
      columnVisibility: visible,
      sorting: [{ id: params.sortBy, desc: params.sortOrder === 'desc' }],
    },
    onRowSelectionChange: setSelected,
    onColumnVisibilityChange: setVisible,
    manualPagination: true,
    manualSorting: true,
    meta: { open: setDetail },
  })
  const selectionCount = Object.values(selected).filter(Boolean).length
  return (
    <section
      className="panel bookings"
      id="bookings"
      aria-labelledby="booking-title"
    >
      <div className="panel-heading">
        <div>
          <h2 id="booking-title">Bookings</h2>
          <p>
            {page
              ? number(page.total) + ' matching records'
              : 'Browse service bookings'}
          </p>
        </div>
        <details className="columns">
          <summary>
            <Columns3 size={17} /> Columns
          </summary>
          <div className="column-menu">
            {table
              .getAllLeafColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <label key={column.id}>
                  <input
                    type="checkbox"
                    checked={column.getIsVisible()}
                    onChange={column.getToggleVisibilityHandler()}
                  />
                  {String(column.columnDef.header)}
                </label>
              ))}
          </div>
        </details>
      </div>
      <div className="filters">
        <SearchField
          key={searchReset}
          value={params.search}
          onChange={onSearch}
        />
        <label>
          Status
          <select
            value={params.status ?? ''}
            onChange={(e) =>
              change({
                status: (e.target.value || undefined) as ListParams['status'],
              })
            }
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {labels[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Provider
          <select
            value={params.providerId ?? ''}
            disabled={!providers.data}
            onChange={(e) =>
              change({ providerId: e.target.value || undefined })
            }
          >
            <option value="">All providers</option>
            {providers.data?.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          From
          <input
            type="date"
            aria-label="From date"
            max={params.endDate}
            value={params.startDate ?? ''}
            onChange={(e) => {
              const startDate = e.target.value || undefined
              change({
                startDate,
                ...(startDate && params.endDate && startDate > params.endDate
                  ? { endDate: undefined }
                  : {}),
              })
            }}
          />
        </label>
        <label>
          To
          <input
            type="date"
            aria-label="To date"
            min={params.startDate}
            value={params.endDate ?? ''}
            onChange={(e) => {
              const endDate = e.target.value || undefined
              change({
                endDate,
                ...(endDate && params.startDate && endDate < params.startDate
                  ? { startDate: undefined }
                  : {}),
              })
            }}
          />
        </label>
        <button
          className="quiet reset"
          onClick={() => {
            reset()
            setSearchReset((n) => n + 1)
          }}
        >
          Reset filters
        </button>
      </div>
      {providers.isError && (
        <Feedback
          error={providers.error}
          retry={providers.refetch}
          label="providers"
        />
      )}
      {query.isFetching && !query.isPending && (
        <p className="refresh" role="status">
          Refreshing bookings…
        </p>
      )}
      {selectionCount > 0 && (
        <p className="selection" role="status">
          {selectionCount} selected{' '}
          <button className="quiet" onClick={() => setSelected({})}>
            Clear selection
          </button>
        </p>
      )}
      <Feedback
        pending={query.isPending}
        error={query.error}
        retry={query.refetch}
        empty={!!page && page.total === 0}
        label="bookings"
      />
      {page && page.total > 0 && query.data?.data.length === 0 && (
        <p className="feedback">
          This page is unavailable.{' '}
          <button onClick={() => change({ page: 1 })}>Go to first page</button>
        </p>
      )}
      {!!query.data?.data.length && (
        <div
          className="table-scroll"
          role="region"
          tabIndex={0}
          aria-label="Scrollable bookings table"
        >
          <table aria-label="Service bookings">
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sort = header.column.getIsSorted()
                    const sortable = header.column.getCanSort()
                    return (
                      <th
                        scope="col"
                        key={header.id}
                        aria-sort={
                          sort
                            ? sort === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : undefined
                        }
                      >
                        {sortable ? (
                          <button
                            className="sort"
                            onClick={() =>
                              change({
                                sortBy: header.column
                                  .id as ListParams['sortBy'],
                                sortOrder: sort === 'asc' ? 'desc' : 'asc',
                              })
                            }
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {sort === 'asc' ? (
                              <ArrowUp size={14} />
                            ) : sort === 'desc' ? (
                              <ArrowDown size={14} />
                            ) : (
                              <ArrowUpDown size={14} />
                            )}
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={row.getIsSelected() ? 'selected' : undefined}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className="pagination">
        <label>
          Rows per page
          <select
            value={params.pageSize}
            onChange={(e) => change({ pageSize: Number(e.target.value) })}
          >
            {pageSizes.map((size) => (
              <option key={size}>{size}</option>
            ))}
          </select>
        </label>
        <span aria-live="polite">
          {page?.totalPages
            ? 'Page ' + number(params.page) + ' of ' + number(page.totalPages)
            : 'No pages'}
        </span>
        <div>
          {[
            {
              label: 'First page',
              Icon: ChevronFirst,
              disabled: params.page <= 1,
              target: 1,
            },
            {
              label: 'Previous page',
              Icon: ChevronLeft,
              disabled: params.page <= 1,
              target: params.page - 1,
            },
            {
              label: 'Next page',
              Icon: ChevronRight,
              disabled: params.page >= (page?.totalPages ?? 0),
              target: params.page + 1,
            },
            {
              label: 'Last page',
              Icon: ChevronLast,
              disabled: params.page >= (page?.totalPages ?? 0),
              target: page?.totalPages ?? 1,
            },
          ].map(({ label, Icon, disabled, target }) => (
            <button
              key={label}
              className="icon"
              aria-label={label}
              disabled={!page || !page.totalPages || disabled}
              onClick={() => change({ page: target })}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      </footer>
      {detail && (
        <BookingDetails
          key={detail}
          id={detail}
          onClose={() => setDetail(undefined)}
        />
      )}
    </section>
  )
}
