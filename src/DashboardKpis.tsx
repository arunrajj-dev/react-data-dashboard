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
              badge: number(stats.counts.completed) + ' completed',
              note:
                number(
                  stats.counts.pending +
                    stats.counts.confirmed +
                    stats.counts.in_progress,
                ) + ' active bookings',
              detail: 'Across matching records',
            },
            {
              label: 'Cancellation rate',
              value:
                (stats.total
                  ? (100 * stats.counts.cancelled) / stats.total
                  : 0
                ).toFixed(1) + '%',
              note: number(stats.counts.cancelled) + ' cancelled bookings',
              detail: 'Share of matching bookings',
            },
            {
              label: 'Completed revenue',
              value: money(stats.revenueMinor),
              note: 'Revenue from fulfilled services',
              detail: 'Completed bookings only',
            },
            {
              label: 'Avg. booking value',
              value: money(stats.averageMinor),
              note: 'Average amount per booking',
              detail: 'Across all matching statuses',
            },
          ].map(({ label, value, badge, note, detail }) => (
            <article className="panel kpi" key={label}>
              <div className="kpi-heading">
                <span className="kpi-label">{label}</span>
                {badge && <span className="badge">{badge}</span>}
              </div>
              <strong>{value}</strong>
              <div className="kpi-footer">
                <span>{note}</span>
                <small>{detail}</small>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
