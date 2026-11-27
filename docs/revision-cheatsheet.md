# Revision cheatsheet

| Topic                               | Code to review                        | Experiment                                                       |
| ----------------------------------- | ------------------------------------- | ---------------------------------------------------------------- |
| Controlled state and effect cleanup | src/Bookings.tsx and src/hooks.ts     | Type several search prefixes before the debounce settles         |
| Remote state and deduplication      | src/api.ts                            | Compare two mounted summary observers with one network request   |
| Deterministic paging                | mock-api/bookingStore.ts              | Sort by amount and move across a page boundary                   |
| URL state                           | src/hooks.ts                          | Apply a filter from page two and use Back, then Forward          |
| Optimistic state                    | src/BookingDetails.tsx and src/api.ts | Read the rollback integration test and observe the pending cache |
| Accessibility                       | src/BookingDetails.tsx and tests/e2e  | Open with Enter, close with Escape, and confirm focus            |
| Rendering                           | src/Lab.tsx                           | Compare Profiler samples and mounted row counts                  |
