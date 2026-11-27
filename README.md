# Service Ledger

Service Ledger is an automotive service analytics dashboard built with React and TypeScript. It lets service operations staff investigate booking activity, compare providers, and update a booking status in one workspace. A deterministic fixture service generates 10,000 bookings across six providers, so the full workflow runs without credentials.

## Dashboard

- Six KPI cards include counts, cancellation rate, completed revenue, and average booking value. Confirmed and cancelled counts appear below their related metrics.
- Daily activity and revenue trends support 7, 30, and 90 days. Status distribution and provider figures share the booking filters. The trend applies its own additional time window.
- The bookings table supports debounced search, provider/status/date filters, server sorting and pagination, column controls, and selection across pages.
- Shareable URLs preserve filters, sorting, and pagination across reloads and browser history.
- A keyboard-accessible drawer displays booking details and supports optimistic status updates with rollback.
- The performance lab compares a 10,000-row DOM with TanStack Virtual and shows React Profiler samples in development.

![Service overview on desktop](docs/screenshots/dashboard-desktop.png)

![Service overview on mobile in dark mode](docs/screenshots/dashboard-mobile.png)

## Local setup

Use Node.js 24 and npm. Run these commands from the repository root.

```bash
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173/dashboard. This serves the production frontend and the fixture API together. To develop with hot reload, run the commands below in separate terminals, then open the URL Vite prints.

```bash
npm run dev:api
npm run dev
```

Vite proxies /api to port 4174. Copy .env.example to .env.local to override VITE_API_URL. The fixture service binds to localhost. With a split-origin deployment, the deployment must provide a same-origin proxy or configure CORS at the upstream API.

## Architecture

```mermaid
flowchart LR
    UI[React dashboard] --> URL[Browser history and filters]
    URL --> Query[TanStack Query]
    Query --> API[Node fixture API with Zod contracts]
    API --> Data[In-memory booking store]
    Query --> Table[TanStack Table]
    Query --> Charts[Recharts and status distribution]
    UI --> Lab[Lazy-loaded TanStack Virtual lab]
```

Vite builds the frontend, Tailwind CSS supplies the styling foundation, and Lucide supplies icons. TanStack Query owns fetched data and shares in-flight requests with identical keys. List keys include every server-side parameter. The standard cache stays fresh for 30 seconds and unused entries expire after five minutes. Detail updates are optimistic; metrics and table pages reconcile from the server after settlement. See the [API contract](docs/api-contract.md) and [system design case study](docs/system-design-case-study.md).

The API filters and sorts the dataset before counting and slicing the requested page. Monetary values are INR integer minor units and are formatted only at display boundaries. The server keeps mutations in memory. Restarting restores the initial fixture data. The date windows use the fixture's fixed reference date so they remain useful over time.

## Tests

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest uses React Testing Library and MSW for component and integration tests. Playwright runs against the built application and the real local fixture service. The browser checks cover navigation, keyboard behavior, mutation persistence, virtualization and automated WCAG checks. GitHub Actions runs the same checks.

## Engineering notes

- [Performance measurements](docs/performance.md) include mounted row counts, bundle sizes, request counts and React Profiler observations.
- [Architecture and Hooks](docs/architecture.md) explains state ownership, effect cleanup, accessibility and reusable APIs.
- [Interview questions](docs/interview-questions.md) and the [revision cheatsheet](docs/revision-cheatsheet.md) tie React concepts to the code.
- At database scale, use indexed database queries, durable writes and separately provisioned aggregate queries. The local service measures frontend behavior with synthetic data.
