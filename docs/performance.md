# Performance measurements

Measurements were collected on 28 November 2026 using Windows x64 build 26300, Node 24.13.0, Chrome 158.0.8127.38 and the deterministic fixture. Browser tests used a headless local session without CPU or network throttling.

| Experiment          | Observed result                                                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Virtualized list    | 15 list items mounted at the top of a 380 px viewport, compared with 10,000 when virtualization was disabled. The browser test scrolled to record 10,000.                                              |
| Search              | Three successive input edits within the debounce interval produced one filtered bookings request. Clearing the input restored the default query.                                                       |
| Query deduplication | Two simultaneous observers produced one MSW-handled request. Remounting while the entry was fresh left the count at one.                                                                               |
| Memoization         | Five unrelated parent updates in the Vite development build recorded 0.00 ms at two-decimal precision per commit with memoization on. The unmemoized list recorded 0.90, 0.80, 0.70, 0.60 and 0.80 ms. |

Profiler samples measure render work inside the list subtree. Rounded values can hide small nonzero costs. These measurements describe the tested workload and browser. They do not establish a general timing or frame-rate guarantee.

## Production bundle

Vite reports decimal kilobytes. Charts load on the dashboard and the lab loads on its own route.

| Asset             |       Raw |      Gzip |
| ----------------- | --------: | --------: |
| Main JavaScript   | 417.86 kB | 126.60 kB |
| Charts JavaScript | 412.98 kB | 116.73 kB |
| Lab JavaScript    |  38.80 kB |  11.56 kB |
| Stylesheet        |  15.74 kB |   4.61 kB |

## Reproduce

Run the [README setup](../README.md), then run the Playwright suite for the virtualization and search counts and the Vitest suite for cache reuse. To sample React render work, run the dev server, open /lab, click **Update parent** five times, and click **Read profiler samples**. Repeat with **Memoize list** disabled. The automated version uses DASHBOARD_DEV_URL set to the running Vite origin. CAPTURE_DASHBOARD=1 captures screenshots and writes the profiler samples to test-results/profiler.json. You can inspect the same interaction with the React DevTools Profiler.

The list uses fixed-height rows, stable keys and five overscan rows. Variable-height content would need measurement and scroll-position reconciliation. Pagination addresses network and server response size, while virtualized rendering addresses DOM work.
