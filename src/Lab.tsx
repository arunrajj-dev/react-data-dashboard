import {
  memo,
  Profiler,
  useCallback,
  useRef,
  useState,
  type ProfilerOnRenderCallback,
} from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
const rows = Array.from({ length: 10000 }, (_, i) => ({
  id: 'demo-' + (i + 1),
  name: 'Synthetic record ' + (i + 1),
}))
const getKey = (index: number) => rows[index].id
const estimate = () => 38
function RowList({ windowed }: { windowed: boolean }) {
  const viewport = useRef<HTMLDivElement>(null)
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => viewport.current,
    estimateSize: estimate,
    getItemKey: getKey,
    overscan: 5,
    enabled: windowed,
  })
  const items = virtual.getVirtualItems()
  return (
    <>
      <p role="status">
        {(windowed ? items.length : rows.length).toLocaleString()} mounted of
        10,000 records
      </p>
      <div
        ref={viewport}
        className="lab-viewport"
        tabIndex={0}
        role="region"
        aria-label="Scrollable synthetic records"
      >
        {windowed ? (
          <div
            role="list"
            aria-label="Virtualized records"
            style={{ height: virtual.getTotalSize(), position: 'relative' }}
          >
            {items.map((item) => (
              <div
                className="lab-row"
                key={item.key}
                role="listitem"
                aria-posinset={item.index + 1}
                aria-setsize={rows.length}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: item.size,
                  transform: 'translateY(' + item.start + 'px)',
                }}
              >
                {rows[item.index].name}
              </div>
            ))}
          </div>
        ) : (
          <div role="list" aria-label="All synthetic records">
            {rows.map((row) => (
              <div className="lab-row" role="listitem" key={row.id}>
                {row.name}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
const MemoList = memo(RowList)
export default function Lab() {
  const [windowed, setWindowed] = useState(true)
  const [memoized, setMemoized] = useState(true)
  const [updates, setUpdates] = useState(0)
  const samples = useRef<{ phase: string; actual: number; base: number }[]>([])
  const [report, setReport] = useState<typeof samples.current>([])
  const record = useCallback<ProfilerOnRenderCallback>(
    (_id, phase, actual, base) => {
      samples.current = [...samples.current.slice(-9), { phase, actual, base }]
    },
    [],
  )
  const List = memoized ? MemoList : RowList
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Performance lab</h1>
          <p>
            Compare DOM windowing and memoization with 10,000 synthetic records.
          </p>
        </div>
      </div>
      <section className="panel lab">
        <div className="lab-controls">
          <label>
            <input
              type="checkbox"
              checked={windowed}
              onChange={(e) => setWindowed(e.target.checked)}
            />{' '}
            Virtualize rows
          </label>
          <label>
            <input
              type="checkbox"
              checked={memoized}
              onChange={(e) => setMemoized(e.target.checked)}
            />{' '}
            Memoize list
          </label>
          <button onClick={() => setUpdates((n) => n + 1)}>
            Update parent ({updates})
          </button>
          <button onClick={() => setReport([...samples.current])}>
            Read profiler samples
          </button>
        </div>
        <Profiler id="records" onRender={record}>
          <List key={String(windowed)} windowed={windowed} />
        </Profiler>
        <p>
          React Profiler timings are available in development. The mounted row
          count is available in every build.
        </p>
        {report.length > 0 && (
          <div className="table-scroll">
            <table>
              <caption>Recent React Profiler samples in milliseconds</caption>
              <thead>
                <tr>
                  <th scope="col">Phase</th>
                  <th scope="col">Actual duration</th>
                  <th scope="col">Estimated full render</th>
                </tr>
              </thead>
              <tbody>
                {report.map((entry, index) => (
                  <tr key={index}>
                    <td>{entry.phase}</td>
                    <td>{entry.actual.toFixed(2)}</td>
                    <td>{entry.base.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
