import {
  CalendarDays,
  Clock3,
  CircleCheck,
  CircleX,
  Wallet,
  Receipt,
} from 'lucide-react'
import { useSummary } from './api'
import { Feedback } from './Feedback'
import { money, number } from './format'
import type { Filters } from '../shared/contracts'
export function DashboardKpis({ filters }: { filters: Filters }) {
  const query = useSummary(filters)
  const stats = query.data
  return (
    <section aria-label="Booking summary">
      <Feedback
        pending={query.isPending}
        error={query.error}
        retry={query.refetch}
        empty={stats?.total === 0}
        label="booking metrics"
      />
      {stats && (
        <div className="kpis">
          {[
            {
              label: 'Total bookings',
              value: number(stats.total),
              note: 'Across matching records',
              Icon: CalendarDays,
            },
            {
              label: 'Active bookings',
              value: number(
                stats.counts.pending +
                  stats.counts.confirmed +
                  stats.counts.in_progress,
              ),
              note: number(stats.counts.confirmed) + ' confirmed',
              Icon: Clock3,
            },
            {
              label: 'Completed bookings',
              value: number(stats.counts.completed),
              note: 'Services fulfilled',
              Icon: CircleCheck,
            },
            {
              label: 'Cancellation rate',
              value:
                (stats.total
                  ? (100 * stats.counts.cancelled) / stats.total
                  : 0
                ).toFixed(1) + '%',
              note: number(stats.counts.cancelled) + ' cancelled',
              Icon: CircleX,
            },
            {
              label: 'Completed revenue',
              value: money(stats.revenueMinor),
              note: 'Completed bookings only',
              Icon: Wallet,
            },
            {
              label: 'Avg. booking value',
              value: money(stats.averageMinor),
              note: 'Across all matching statuses',
              Icon: Receipt,
            },
          ].map(({ label, value, note, Icon }) => (
            <article className="panel kpi" key={label}>
              <div className="kpi-label">
                <span>{label}</span>
                <span className="metric-icon">
                  <Icon size={17} />
                </span>
              </div>
              <strong>{value}</strong>
              <small>{note}</small>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
