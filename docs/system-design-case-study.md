# Designing a Scalable React Analytics Dashboard

Service teams need aggregate booking context and a way to inspect individual records within the same filter scope. Users can search by booking number or customer, combine date and status filters, sort deterministically, open a record, and edit its status. The interface must remain usable on mobile, expose status and error messages to assistive technology, and keep payloads and rendering work bounded.

## Component architecture

```mermaid
flowchart TD
  Shell --> Dashboard
  Shell --> PerformanceLab
  Dashboard --> KPIs
  Dashboard --> Trends
  Dashboard --> StatusDistribution
  Dashboard --> BookingsTable
  BookingsTable --> Filters
  BookingsTable --> Dialog
```

The shell owns view navigation and theme. Controls and details own transient UI state. Browser history owns shareable query state. TanStack Query owns remote snapshots and their lifecycles. See the [API contract](api-contract.md) for endpoints and payload definitions.

## Fetching and caching

```mermaid
sequenceDiagram
  participant UI as React
  participant Q as TanStack Query
  participant API as Fixture API
  UI->>Q: Observe normalized query key
  Q->>API: Fetch with AbortSignal
  API-->>Q: Validated page or aggregates
  Q-->>UI: Return cached query state
```

```mermaid
flowchart LR
  Key --> Fresh{Fresh entry?}
  Fresh -->|Yes| Reuse
  Fresh -->|No| Flight{Request in flight?}
  Flight -->|Yes| Join
  Flight -->|No| Fetch
  Fetch --> Cache
```

Queries share a 30-second freshness window and five-minute garbage-collection window. Changing the filter key unsubscribes from the old request. TanStack Query can cancel it when the last observer leaves. The fetch signal combines cancellation with a timeout. The fixture's response schemas protect the UI from receiving an unexpected shape.

## Pagination, filters and sorting

```mermaid
flowchart LR
  Draft[Search draft] --> Debounce --> URL[URL params]
  Immediate[Other filters] --> URL
  URL --> Normalize --> Key[Query key]
  Key --> Filter --> Sort --> Count --> Slice
  Navigation[Back and forward] --> URL
```

The server validates, filters, sorts with a stable ID tie-breaker, counts, and slices. Server pagination bounds transfer size and allows the API to enforce scope. Offset pagination supports jumping to the last page, but it can become expensive for deep queries and pages can shift during writes. A production database could use cursor pagination for large streams and indexes on relevant filter/sort pairs. Client-side filtering is viable when the full dataset is small, safe to ship, and can be cached for instant interaction. Virtualization bounds mounted DOM nodes for records already available. It can be paired with pagination when both network and rendering costs matter.

## Mutation

```mermaid
flowchart LR
  Edit --> Snapshot[Snapshot and update detail]
  Snapshot --> PATCH
  PATCH -->|Success| Commit[Cache server result]
  PATCH -->|Failure| Restore[Restore snapshot]
  Commit --> Invalidate
  Restore --> Invalidate
```

A pending write blocks another write to the same booking in the UI, including after reopening the drawer. Writes for different bookings use distinct detail keys. The fixture server is authoritative and updates its in-memory record. The table and aggregates refetch so changing a status correctly moves the record across filters and updates revenue. Across browsers, the fixture uses last write wins. Version checks or ETags would be appropriate with shared durable data.

## Recovery

```mermaid
flowchart LR
  Request --> Check{Result}
  Check -->|Success| Content
  Check -->|Transient failure| Retry[Bounded automatic retry]
  Retry --> Check
  Check -->|Terminal failure| Pane[Inline error and retry button]
  Pane --> Request
  Check -->|Cancelled| NewKey[Follow active query key]
```

Independent queries isolate table, KPI and chart errors. An application error boundary handles unexpected render failures. Browser tests verify focus, theme, history and scrolling. MSW validates slow requests, cache reuse and rollback. Native landmarks, labeled controls, semantic tables, accessible text equivalents and dialog focus support keyboard and screen-reader use.

## Scaling and trade-offs

Lazy loading separates chart and lab code. The lab compares actual mounted rows and samples React render duration in development. Synchronous fixture filtering and index-free sorting scan the matching dataset on demand. The fixture offers a frontend experiment and makes no claim about production backend capacity. A larger system needs indexed storage, aggregate computations with independent budgets, authorization, durable revisions, observability and load testing under representative traffic. See [measured frontend behavior](performance.md).
