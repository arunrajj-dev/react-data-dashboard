import { lazy, Suspense, useEffect, useMemo, useReducer, useState } from 'react'
import {
  Activity,
  CarFront,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Moon,
  Search,
  Sun,
  Table2,
} from 'lucide-react'
import { ThemeContext, useBookingFilters, useTheme } from './hooks'
import { DashboardKpis } from './DashboardKpis'
import { Bookings } from './Bookings'
const Charts = lazy(() => import('./Charts'))
const Lab = lazy(() => import('./Lab'))
export default function App() {
  const [dark, toggle] = useReducer(
    (current: boolean) => !current,
    false,
    () =>
      sessionStorage.getItem('theme') === 'dark' ||
      (sessionStorage.getItem('theme') === null &&
        matchMedia('(prefers-color-scheme: dark)').matches),
  )
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    sessionStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])
  const theme = useMemo(() => ({ dark, toggle }), [dark])
  return (
    <ThemeContext.Provider value={theme}>
      <Shell />
    </ThemeContext.Provider>
  )
}
function Shell() {
  const [menu, setMenu] = useState(false)
  const { dark, toggle } = useTheme()
  const lab = location.pathname === '/lab'
  const base = lab ? '/dashboard' : ''
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className={'sidebar' + (menu ? ' open' : '')} id="navigation">
        <a className="brand" href="/dashboard">
          <span className="brand-icon">
            <CarFront size={22} />
          </span>
          <span>
            Service Ledger<small>Service analytics</small>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <a
            href={base + '#overview'}
            onClick={() => setMenu(false)}
            aria-current={lab ? undefined : 'page'}
          >
            <LayoutDashboard size={18} />
            Overview
          </a>
          <a href={base + '#bookings'} onClick={() => setMenu(false)}>
            <Table2 size={18} />
            Bookings
          </a>
          <a href="/lab" aria-current={lab ? 'page' : undefined}>
            <FlaskConical size={18} />
            Performance lab
          </a>
        </nav>
        <div className="sidebar-footer">
          <Activity size={16} /> Synthetic fixture data
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon mobile-menu"
            aria-label="Toggle navigation"
            aria-controls="navigation"
            aria-expanded={menu}
            onClick={() => setMenu((open) => !open)}
          >
            <Menu size={20} />
          </button>
          <span className="breadcrumb">
            Workspace <span>/</span> {lab ? 'Performance lab' : 'Overview'}
          </span>
          <div className="top-actions">
            {!lab && (
              <button
                className="quiet"
                aria-label="Find a booking"
                onClick={() =>
                  document.getElementById('booking-search')?.focus()
                }
              >
                <Search size={17} />
                <span>Find a booking</span>
              </button>
            )}
            <button
              className="icon"
              aria-label={dark ? 'Use light theme' : 'Use dark theme'}
              onClick={toggle}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {lab ? (
            <Suspense fallback={<p role="status">Loading performance lab…</p>}>
              <Lab />
            </Suspense>
          ) : (
            <Dashboard />
          )}
        </main>
      </div>
    </>
  )
}
function Dashboard() {
  const { params, change, reset } = useBookingFilters()
  const { search, status, providerId, startDate, endDate } = params
  const filters = { search, status, providerId, startDate, endDate }
  return (
    <>
      <div className="page-heading" id="overview">
        <div>
          <h1>Service overview</h1>
          <p>
            Track booking activity, service outcomes, and completed revenue.
          </p>
        </div>
        <span className="snapshot">Fixture through 28 Nov 2026</span>
      </div>
      <DashboardKpis filters={filters} />
      <Suspense fallback={<p role="status">Loading charts…</p>}>
        <Charts filters={filters} />
      </Suspense>
      <Bookings params={params} change={change} reset={reset} />
    </>
  )
}
