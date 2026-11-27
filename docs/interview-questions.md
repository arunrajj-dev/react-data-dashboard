# React dashboard interview questions

Each entry provides a short answer, a longer explanation to expand in conversation, a TypeScript or React example tied to this repository, a dashboard use case, a misconception to address, a trade-off, and a follow-up.

## 1. What is React?

**30-second answer**

React is a library for describing user interfaces with components.

**Two-minute explanation**

Components turn props and state into elements. React coordinates updates and commits the changes to the host environment. Splitting a dashboard into related components lets each part have a clear responsibility.

```tsx
<DashboardKpis filters={filters} />
```

- **Dashboard use** — Compose the summary, charts, and table.
- **Common misconception** — React also needs libraries or browser APIs for routing and remote data.
- **Performance trade-off** — Each abstraction adds a boundary to maintain.
- **Follow-up** — Where should cross-component state live?

## 2. How does React rendering work?

**30-second answer**

A render calculates UI. A commit applies the result.

**Two-minute explanation**

Mounting or updating schedules React to call component functions. React reconciles the returned tree and commits necessary DOM changes. Effects run around committed changes according to their kind.

```tsx
setUpdates((n) => n + 1)
```

- **Dashboard use** — Measure a parent update in the performance lab.
- **Common misconception** — A render can run without a DOM mutation.
- **Performance trade-off** — Keep render pure so work can be repeated safely.
- **Follow-up** — When does an effect run?

## 3. What is the Virtual DOM?

**30-second answer**

It describes the UI as a tree of React elements in memory.

**Two-minute explanation**

JSX creates descriptions, which React uses to determine the next UI. Actual elements in the browser are produced by the renderer. Windowing is a distinct technique that limits what the tree contains.

```tsx
const row = <span>{booking.bookingNumber}</span>
```

- **Dashboard use** — Render booking number cells through the table adapter.
- **Common misconception** — A virtual DOM still incurs computation and allocation.
- **Performance trade-off** — A smaller tree can be faster to reconcile.
- **Follow-up** — How does virtualization change the tree?

## 4. What is reconciliation?

**30-second answer**

React compares element types and keys to decide which component instances to preserve.

**Two-minute explanation**

The same type at the same keyed position can retain state. Replacing the type or key resets that component. This behavior helps make list updates predictable.

```tsx
<BookingDetails key={detail} id={detail} onClose={close} />
```

- **Dashboard use** — Reset drawer-local form state when the booking changes.
- **Common misconception** — A key is local to its sibling list.
- **Performance trade-off** — Forcing a remount also resets focus and effects.
- **Follow-up** — How can you intentionally reset component state?

## 5. Why are keys important?

**30-second answer**

Keys give siblings stable identity as their order changes.

**Two-minute explanation**

Stable booking IDs allow React to match rendered rows and avoid reusing instance state for the wrong record. Selection uses the same server-issued record identifiers independently of the current rendered order.

```tsx
getRowId: (row: Booking) => row.id
```

- **Dashboard use** — Keep selection associated with records across sorted pages.
- **Common misconception** — Indexes are unstable when a collection is reordered.
- **Performance trade-off** — Stable IDs require a unique source field.
- **Follow-up** — What happens when keys collide?

## 6. What are controlled components?

**30-second answer**

A controlled input gets its current value from React state.

**Two-minute explanation**

The input sends changes to a handler, which updates state and leads to a new rendered value. The dashboard stores the draft immediately and updates the URL once the draft settles.

```tsx
<input value={draft} onChange={(e) => setDraft(e.target.value)} />
```

- **Dashboard use** — Keep search visible and responsive while debouncing.
- **Common misconception** — Debounce the external action while updating the displayed value immediately.
- **Performance trade-off** — Immediate local updates create more renders than an uncontrolled input.
- **Follow-up** — How can you preserve caret position?

## 7. What is the difference between props and state?

**30-second answer**

Props are inputs from a parent. State represents a component-owned snapshot.

**Two-minute explanation**

A component reads both when rendering. The parent can lift shared information and pass it down. A state setter requests a future render with a new snapshot.

```tsx
const [detail, setDetail] = useState<string>()
```

- **Dashboard use** — Store the selected drawer record ID in the table feature.
- **Common misconception** — Editing an object in place can leave its identity unchanged.
- **Performance trade-off** — Lift only information that consumers actually share.
- **Follow-up** — When would context help?

## 8. How does useEffect work?

**30-second answer**

An effect synchronizes committed React state with an external system.

**Two-minute explanation**

React runs setup after a commit and invokes cleanup before setup runs again or on unmount. Dependencies describe which values participate in the synchronization. Strict Mode adds an extra development cycle.

```tsx
useEffect(() => {
  const timer = setTimeout(commit, delay)
  return () => clearTimeout(timer)
}, [commit, delay])
```

- **Dashboard use** — Cancel obsolete debounce timers.
- **Common misconception** — Render-time values can usually be derived without an effect.
- **Performance trade-off** — Effects introduce a second phase and require careful cleanup.
- **Follow-up** — Why can a timer run twice in development?

## 9. What causes stale closures in Hooks?

**30-second answer**

A function can retain the values from the render that created it.

**Two-minute explanation**

Timer callbacks, listeners, and memoized functions can keep old values when an effect omits a dependency. Functional updates are appropriate when a result depends on the current state.

```tsx
setSearchReset((n) => n + 1)
```

- **Dashboard use** — Clear an outstanding search draft during Reset.
- **Common misconception** — Adding an empty dependency array can freeze values.
- **Performance trade-off** — Resubscribing can cost work, and refs need explicit synchronization.
- **Follow-up** — When would you use a ref?

## 10. When should you use useMemo?

**30-second answer**

Memoize a measured expensive computation or a value with an identity-sensitive consumer.

**Two-minute explanation**

React may reuse the computed result while dependencies remain equal. The theme context object uses this to avoid changing identity for logically identical state.

```tsx
const theme = useMemo(() => ({ dark, toggle }), [dark])
```

- **Dashboard use** — Provide a stable theme value to context consumers.
- **Common misconception** — Memoization is a performance tool and React can discard cached results.
- **Performance trade-off** — Comparing dependencies and retaining values carry overhead.
- **Follow-up** — How do you measure whether this helps?

## 11. When should you use useCallback?

**30-second answer**

Use it to stabilize a callback consumed by an effect or memoized child.

**Two-minute explanation**

React retains the function identity across renders with equal dependencies. Its closure still depends on the values captured when it was created.

```tsx
const onSearch = useCallback((search: string) => change({ search }), [change])
```

- **Dashboard use** — Keep the debounce effect dependency stable.
- **Common misconception** — A memoized callback still executes each time it is invoked.
- **Performance trade-off** — Stable identity needs accurate dependency tracking.
- **Follow-up** — When is an inline handler simpler?

## 12. What is React.memo?

**30-second answer**

It lets React reuse a component's rendered work when its props are unchanged.

**Two-minute explanation**

React compares props using shallow equality by default. Own state and context updates can still render the component. The lab demonstrates the effect with an unrelated parent counter.

```tsx
const MemoList = memo(RowList)
```

- **Dashboard use** — Compare parent updates with memoization enabled and disabled.
- **Common misconception** — Objects allocated inline are new props even with equal fields.
- **Performance trade-off** — Prop comparisons are another cost.
- **Follow-up** — What can a custom comparison get wrong?

## 13. What is the difference between local and server state?

**30-second answer**

Local state belongs to the UI. Server state represents externally owned data.

**Two-minute explanation**

Local state holds the drawer draft and column visibility. Server snapshots can expire or change elsewhere, so their cache needs freshness, errors, and invalidation. Filters sit in browser history for sharing.

```tsx
const query = useBookings(params)
```

- **Dashboard use** — Read a page without copying it into component state.
- **Common misconception** — Cached data may be stale even if it is present.
- **Performance trade-off** — Freshness competes with request volume.
- **Follow-up** — Which state survives a reload?

## 14. Why use TanStack Query?

**30-second answer**

It coordinates the remote data lifecycle across consumers.

**Two-minute explanation**

Matching keys share cached values and pending requests. The query owns retry, freshness, cancellation, and invalidation. This replaces repeated imperative fetching logic in components.

```tsx
useQuery(bookingOptions(params))
```

- **Dashboard use** — Let KPIs and provider performance share summary data.
- **Common misconception** — Keys still need every relevant input.
- **Performance trade-off** — The library adds runtime weight and configuration to learn.
- **Follow-up** — How would you structure list keys?

## 15. How does query caching work?

**30-second answer**

Query keys identify remote data snapshots.

**Two-minute explanation**

Freshness controls when the cache may be reused without refetching, while garbage collection controls how long an inactive entry survives. Active observers can share an in-flight request.

```tsx
{ staleTime: 30_000, gcTime: 300_000 }
```

- **Dashboard use** — Return to a recently visited booking page.
- **Common misconception** — Stale data can still be displayed.
- **Performance trade-off** — Longer lifetimes increase reuse and memory use.
- **Follow-up** — How do invalidation and refetch differ?

## 16. What is cache invalidation?

**30-second answer**

It marks data stale and can refetch active observers.

**Two-minute explanation**

A changed booking may affect page membership, order, counts and revenue. Invalidation targets key prefixes and allows the server to recompute all those dependent results.

```tsx
client.invalidateQueries({ queryKey: keys.dashboard })
```

- **Dashboard use** — Refresh metrics after a status write.
- **Common misconception** — Updating one detail cache entry leaves dependent aggregate keys untouched.
- **Performance trade-off** — Broad prefixes can cause additional requests.
- **Follow-up** — How would you narrow invalidation safely?

## 17. What is optimistic UI?

**30-second answer**

It displays the expected result before the write finishes.

**Two-minute explanation**

The drawer snapshots the existing booking, applies the expected status in cache, and renders it while PATCH runs. When the server replies, the cache reconciles with the authoritative response.

```tsx
client.setQueryData(keys.detail(id), { ...previous, status })
```

- **Dashboard use** — Show the chosen status while saving.
- **Common misconception** — The server still validates and commits changes.
- **Performance trade-off** — The faster feedback requires a rollback path.
- **Follow-up** — Which operations are poor candidates?

## 18. How do you roll back a failed optimistic update?

**30-second answer**

Restore the cached snapshot and communicate the failure.

**Two-minute explanation**

Cancel a pending read, capture the previous value, apply the optimistic value, then restore the snapshot in the error handler. Different booking IDs have separate snapshots.

```tsx
if (previous) client.setQueryData(keys.detail(id), previous)
```

- **Dashboard use** — Return the drawer to its prior status after a failed PATCH.
- **Common misconception** — Overlapping writes to the same record can make a snapshot obsolete.
- **Performance trade-off** — Blocking a second same-booking write favors correctness over throughput.
- **Follow-up** — How would server versioning help?

## 19. How does server-side pagination work?

**30-second answer**

The API returns a bounded page and count metadata.

**Two-minute explanation**

Apply filters and deterministic ordering to the set first. Count matching records, then slice. This preserves total pages and puts each row in the correct page for that ordering.

```tsx
filtered.slice((page - 1) * pageSize, page * pageSize)
```

- **Dashboard use** — Return 20 booking rows from 10,000 records by default.
- **Common misconception** — Slicing before filtering produces incomplete results.
- **Performance trade-off** — Offset queries can become expensive at deep pages.
- **Follow-up** — When would you choose cursors?

## 20. What is the difference between client-side and server-side filtering?

**30-second answer**

Client filtering processes downloaded rows. Server filtering happens before transfer.

**Two-minute explanation**

Publishing a small safe collection can enable instant client filters. Server processing is appropriate when payloads are large or access rules have to apply before data leaves the server.

```tsx
const filtered = filterBookings(rows, params)
```

- **Dashboard use** — Apply provider, status, dates, and search before slicing.
- **Common misconception** — Filtering a single downloaded page cannot describe the full dataset.
- **Performance trade-off** — Server filtering introduces request latency.
- **Follow-up** — How would you index the search fields?

## 21. What is debouncing?

**30-second answer**

Debouncing waits for a quiet interval before applying a value.

**Two-minute explanation**

Every change schedules a timer and cleans up the prior timer. The final text becomes the URL search value and resets the page, so rapid typing commits one filter change.

```tsx
const search = useDebounce(draft, 350)
```

- **Dashboard use** — Reduce booking search requests while typing.
- **Common misconception** — The input itself should still update immediately.
- **Performance trade-off** — A long delay cuts requests at the cost of perceived response time.
- **Follow-up** — How do fake timers test cleanup?

## 22. What is throttling?

**30-second answer**

Throttling limits how often an operation can run within a time interval.

**Two-minute explanation**

Unlike a quiet-period debounce, throttling can keep issuing periodic work during sustained activity. Frame-based scheduling is a related way to coalesce visual updates.

```tsx
const frame = requestAnimationFrame(updateViewport)
```

- **Dashboard use** — Consider frame scheduling when adding custom scroll telemetry to the lab.
- **Common misconception** — The dashboard uses TanStack Virtual for scroll tracking and debounces text search.
- **Performance trade-off** — A trailing update may be required to capture the final value.
- **Follow-up** — Why would scroll feel wrong with quiet-period debouncing?

## 23. How do you cancel an API request?

**30-second answer**

Pass an AbortSignal to fetch and abort when the result is obsolete.

**Two-minute explanation**

TanStack Query supplies a signal for the observed key. The client combines it with a timeout signal. Cancelling the fetch releases client work; the server may already have completed its work.

```tsx
const signal = AbortSignal.any([querySignal, AbortSignal.timeout(8000)])
```

- **Dashboard use** — Cancel a stale booking search when the active key changes.
- **Common misconception** — Aborting a write does not guarantee that the server reversed it.
- **Performance trade-off** — Timeouts can interrupt legitimate slow requests.
- **Follow-up** — How do you distinguish cancellation and timeout?

## 24. What is virtualization?

**30-second answer**

Virtualization mounts the visible window plus a small buffer.

**Two-minute explanation**

The library calculates the range from scroll position and uses an outer spacer to preserve scroll size. Keys and positions associate existing elements with stable records.

```tsx
useVirtualizer({ count: rows.length, getScrollElement, estimateSize })
```

- **Dashboard use** — Scroll the performance lab's 10,000-record dataset.
- **Common misconception** — The full list may still be in memory.
- **Performance trade-off** — Overscan trades extra DOM nodes for smoother scrolling.
- **Follow-up** — What changes with variable-height rows?

## 25. How does TanStack Table work?

**30-second answer**

It produces table models and feature state while React renders the markup.

**Two-minute explanation**

Column definitions describe accessors, headers and cells. The app registers features for visibility, selection, sorting and pagination. Manual modes let the API perform data processing.

```tsx
useTable({
  features,
  columns,
  data,
  manualSorting: true,
  manualPagination: true,
})
```

- **Dashboard use** — Render semantic service booking rows from a server page.
- **Common misconception** — The adapter supplies behavior and models. The app owns accessibility markup.
- **Performance trade-off** — Typed feature setup takes more code than a static table.
- **Follow-up** — Why keep column definitions stable?

## 26. How do you synchronize filters with URL parameters?

**30-second answer**

Make the normalized URL parameters the source of shareable state.

**Two-minute explanation**

Read the browser search string through an external store subscription. A filter action writes a new history entry, and navigation notifies the store. Parsing gives invalid parameters safe defaults.

```tsx
history.pushState(null, '', location.pathname + target + location.hash)
```

- **Dashboard use** — Restore a filtered page using Back and Forward.
- **Common misconception** — pushState itself does not emit popstate.
- **Performance trade-off** — Creating history entries per committed update can make long search sessions verbose.
- **Follow-up** — When would replaceState be appropriate?

## 27. How do you avoid unnecessary re-renders?

**30-second answer**

Localize transient state and stabilize meaningful inputs before adding memoization.

**Two-minute explanation**

Search draft state lives next to the input. Table columns and empty fallback arrays have stable identities. The lab demonstrates memoized list reuse under unrelated parent updates.

```tsx
const noRows: Booking[] = []
```

- **Dashboard use** — Keep a stable table data fallback while the query loads.
- **Common misconception** — A component render alone does not imply a DOM update.
- **Performance trade-off** — Memoization is worth evaluating with realistic data.
- **Follow-up** — How do you identify reference churn?

## 28. How do you profile React applications?

**30-second answer**

Use the DevTools Profiler or React Profiler to inspect commits and render duration.

**Two-minute explanation**

Reproduce a specific interaction under known conditions. Inspect what rendered and compare similar workloads across runs. Development tooling and hardware can affect the timings.

```tsx
<Profiler id="records" onRender={record}>
  <List windowed />
</Profiler>
```

- **Dashboard use** — Compare the lab's parent updates with memoization enabled and disabled.
- **Common misconception** — Profiler render duration excludes many browser costs.
- **Performance trade-off** — Instrumentation brings overhead and can affect samples.
- **Follow-up** — How would you measure input responsiveness separately?

## 29. What is code splitting?

**30-second answer**

A build can place separately loaded features into different chunks.

**Two-minute explanation**

Dynamic import creates a boundary Vite can emit separately. Chunks reduce upfront code and allow the browser to fetch feature code only when used.

```tsx
const Lab = lazy(() => import('./Lab'))
```

- **Dashboard use** — Load lab code when the user visits /lab.
- **Common misconception** — Splitting redistributes bytes and can also add network requests.
- **Performance trade-off** — Small features may cost more to split than to bundle together.
- **Follow-up** — How would you pick split boundaries?

## 30. How does lazy loading work?

**30-second answer**

React.lazy resolves a component from a dynamic import and suspends until it loads.

**Two-minute explanation**

A nearby Suspense fallback covers the pending state. Import failures propagate to an error boundary. A route-level split excludes the lab from dashboard navigation until requested.

```tsx
<Suspense fallback={<p>Loading charts…</p>}>
  <Charts filters={filters} />
</Suspense>
```

- **Dashboard use** — Show a chart loading indicator while the bookings section renders.
- **Common misconception** — The lazy chunk still has its own first-load latency.
- **Performance trade-off** — Preloading may help frequent routes while increasing early traffic.
- **Follow-up** — Where would you put the error boundary?

## 31. How do you handle API errors?

**30-second answer**

Map failures to actionable, safe messages near the affected UI.

**Two-minute explanation**

The client validates responses and classifies errors. TanStack Query retries a bounded number of transient failures. A separate retry button handles terminal errors without hiding independent data.

```tsx
if (!parsed.success)
  throw new ApiError('The service returned an unexpected response.', 422)
```

- **Dashboard use** — Keep bookings usable if a chart fails.
- **Common misconception** — A retry cannot fix validation errors.
- **Performance trade-off** — Retries may delay feedback and increase load.
- **Follow-up** — Which errors should you retry automatically?

## 32. How do you test React components?

**30-second answer**

Render with the necessary providers and test observable user behavior.

**Two-minute explanation**

Select by role or label, perform an interaction, and assert the result. Use controlled network handlers for error conditions, and Playwright for browser-specific behavior such as native dialog focus.

```tsx
await userEvent.click(screen.getByRole('button', { name: 'Retry bookings' }))
```

- **Dashboard use** — Verify a page recovers after a network failure.
- **Common misconception** — Implementation details make tests fragile.
- **Performance trade-off** — Higher-level tests cover more behavior and are slower.
- **Follow-up** — Which behaviors need a real browser?

## 33. What is the role of MSW?

**30-second answer**

MSW intercepts requests and provides repeatable HTTP responses.

**Two-minute explanation**

Tests exercise the real API client and TanStack Query while replacing network responses. Delayed handlers permit cancellation and pending mutation assertions; error responses exercise retry or rollback.

```tsx
http.patch('*/api/bookings/:id', () => new HttpResponse(null, { status: 503 }))
```

- **Dashboard use** — Trigger a controlled booking status rollback.
- **Common misconception** — Matching mocked responses does not replace tests against the real fixture API.
- **Performance trade-off** — Handlers must stay aligned with the API contract.
- **Follow-up** — How do you detect an unhandled request?

## 34. How do you build accessible data tables?

**30-second answer**

Use native table semantics, accessible controls, and visible focus.

**Two-minute explanation**

Column headers describe the grid and aria-sort reports active sorting. Native buttons support keyboard interaction. The wrapping region can receive focus and be scrolled on narrow screens.

```tsx
<th scope="col" aria-sort="ascending">
  Amount
</th>
```

- **Dashboard use** — Make the sortable service booking table usable by keyboard.
- **Common misconception** — A clickable cell alone lacks button semantics.
- **Performance trade-off** — Adding keyboard focus to every static cell would create many tab stops.
- **Follow-up** — When would an ARIA grid be warranted?

## 35. How would you design a dashboard handling millions of database records?

**30-second answer**

Use bounded queries, indexed data access, and separately optimized aggregates.

**Two-minute explanation**

Keep list requests small. Design indexes for actual filter/sort combinations and use cursors for deep navigation when appropriate. Add authorization, durable writes, cache policy, observability, and load tests; feed charts from bounded aggregate endpoints.

```tsx
const options = bookingOptions({ ...params, pageSize: 20 })
```

- **Dashboard use** — Use the same bounded request model shown by the fixture while replacing its in-memory store.
- **Common misconception** — The fixture cannot establish production database throughput.
- **Performance trade-off** — Exact counts, offset navigation and real-time aggregates can be expensive.
- **Follow-up** — What service-level objectives would you choose?
