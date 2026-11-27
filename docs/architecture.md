# Architecture and React practice

The overview combines a summary, independently loaded charts, a paginated table, and a details dialog. The shell owns responsive navigation. The URL owns search, filters, page and sort. The table owns view-only column visibility and row selection. The drawer owns the form draft, and TanStack Query owns the authoritative response cache.

| Hook              | Inputs                                    | Result                                                           |
| ----------------- | ----------------------------------------- | ---------------------------------------------------------------- |
| useDebounce       | A typed value and a delay in milliseconds | Last value to settle after the delay                             |
| useUrlQueryState  | None                                      | Parsed parameters and a functional setter that pushes history    |
| useBookingFilters | None                                      | Current parameters, a patch operation with page reset, and reset |
| useBookings       | Validated list parameters                 | TanStack Query page result and request state                     |
| useBookingDetails | Stable booking ID                         | TanStack Query booking result and request state                  |
| useTheme          | Theme provider above the caller           | Theme flag and toggle                                            |

## Runnable examples

- On the dashboard, type in Search bookings. A controlled input stores each keystroke in local state. Its debounce effect cleans up the previous timer. The committed value is lifted to the dashboard so the table and metrics read one scope.
- Select multiple rows, switch pages, and return. Stable IDs associate each row with its selection state. React reuses children for matching keys where they remain in the rendered tree.
- Open a booking with Enter and dismiss it with Escape. The dialog effect opens the native modal after mount and restores trigger focus during cleanup. The DOM reference is stored in useRef.
- Toggle the theme. useReducer transitions the Boolean flag. useContext distributes it to the shell. Memoizing the provider value avoids notifying consumers when that value has no logical change.
- In the performance lab, update the parent with memoization enabled and disabled. The parent passes a Boolean prop with stable identity. The stable profiler callback records timing samples without triggering state changes.

Do immutable updates. Mutating an existing object in place can keep its identity unchanged, skip updates based on equality, and modify a snapshot used by an earlier render. Effects synchronize with external systems such as timers, storage, browser events, or the dialog. Derive render-time values in render. Declare values consumed by the effect in its dependencies, and use functional state updates when the next state depends on the previous one. A callback retained beyond its render can otherwise read stale state.

React Strict Mode runs additional development checks, including an effect setup-cleanup-setup cycle. Cleanup makes the timer and native dialog safe across that cycle. TanStack Query handles data fetching independently of the lifecycle of any one component.

## Accessibility and responsive design

The modal uses native modality and focus containment. Escape closes it and the trigger regains focus when it remains mounted. Table column headers use scope and aria-sort. Form controls have names, and live status messages announce loading and selection changes. Trend data has a tabular equivalent. The status chart exposes readable counts. CSS honors reduced motion and retains visible keyboard focus. Narrow screens collapse navigation and keep the full table inside a horizontally scrollable region.
