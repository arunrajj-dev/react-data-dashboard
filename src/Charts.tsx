import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { labels, statuses, type Filters } from '../shared/contracts'
import { useDistribution, useSummary, useTrends } from './api'
import { Feedback } from './Feedback'
import { money, number } from './format'
export default function Charts({ filters }: { filters: Filters }) {
  const [range, setRange] = useState(30)
  const [view, setView] = useState<'count' | 'revenueMinor'>('count')
  const trend = useTrends(filters, range)
  const emptyTrend = trend.data?.every((point) => point.count === 0)
  return (
    <section className="panel chart" aria-labelledby="trend-title">
      <div className="panel-heading">
        <div>
          <h2 id="trend-title">Booking activity</h2>
          <p>Daily activity within the current filters</p>
        </div>
        <div className="chart-controls">
          <select
            aria-label="Trend metric"
            value={view}
            onChange={(event) =>
              setView(event.target.value === 'count' ? 'count' : 'revenueMinor')
            }
          >
            <option value="count">Bookings</option>
            <option value="revenueMinor">Revenue</option>
          </select>
          <div
            className="range-switch"
            role="group"
            aria-label="Trend date range"
          >
            {[90, 30, 7].map((days) => (
              <button
                className="quiet"
                key={days}
                aria-pressed={range === days}
                onClick={() => setRange(days)}
              >
                Last {days} days
              </button>
            ))}
          </div>
        </div>
      </div>
      <Feedback
        pending={trend.isPending}
        error={trend.error}
        retry={trend.refetch}
        empty={emptyTrend}
        label="trend data"
      />
      {trend.data && !emptyTrend && (
        <>
          <div className="chart-canvas" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                accessibilityLayer={false}
                data={trend.data}
                margin={{ top: 12, right: 9, left: 4, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="activity-fill"
                    x1="0"
                    x2="0"
                    y1="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--accent)"
                      stopOpacity={0.24}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--accent)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="date"
                  tickFormatter={(date) => date.slice(5)}
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  width={view === 'count' ? 32 : 68}
                  tickFormatter={view === 'count' ? number : money}
                  tick={{ fill: 'var(--muted)', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => [
                    view === 'count'
                      ? number(Number(value))
                      : money(Number(value)),
                    view === 'count' ? 'Bookings' : 'Completed revenue',
                  ]}
                  contentStyle={{
                    background: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={view}
                  stroke="var(--accent)"
                  strokeWidth={1.5}
                  fill="url(#activity-fill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <details className="chart-data">
            <summary>View daily figures</summary>
            <div className="table-scroll">
              <table>
                <caption>Daily booking counts and completed revenue</caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Bookings</th>
                    <th scope="col">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {trend.data.map((p) => (
                    <tr key={p.date}>
                      <td>{p.date}</td>
                      <td>{number(p.count)}</td>
                      <td>{money(p.revenueMinor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  )
}

export function BookingBreakdown({ filters }: { filters: Filters }) {
  const distribution = useDistribution(filters)
  const summary = useSummary(filters)
  const total = statuses.reduce(
    (sum, status) => sum + (distribution.data?.[status] ?? 0),
    0,
  )
  return (
    <div className="charts breakdown">
      <section className="panel chart" aria-labelledby="status-title">
        <div className="panel-heading">
          <div>
            <h2 id="status-title">Booking status</h2>
            <p>Distribution across matching bookings</p>
          </div>
        </div>
        <Feedback
          pending={distribution.isPending}
          error={distribution.error}
          retry={distribution.refetch}
          empty={distribution.data !== undefined && total === 0}
          label="status data"
        />
        {distribution.data && total > 0 && (
          <ul className="status-chart">
            {statuses.map((status) => {
              const value = distribution.data[status]
              return (
                <li key={status}>
                  <div>
                    <span>{labels[status]}</span>
                    <strong>{number(value)}</strong>
                  </div>
                  <div className="track" aria-hidden="true">
                    <span
                      className={status}
                      style={{ width: (value / total) * 100 + '%' }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      {!!summary.data?.total && (
        <section className="panel provider-panel">
          <details>
            <summary>Provider performance</summary>
            <div className="table-scroll">
              <table>
                <caption>
                  Matching bookings and completed revenue by provider
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Provider</th>
                    <th scope="col">Bookings</th>
                    <th scope="col">Completed revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.data.providers.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td>{number(p.total)}</td>
                      <td>{money(p.revenueMinor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}
    </div>
  )
}
