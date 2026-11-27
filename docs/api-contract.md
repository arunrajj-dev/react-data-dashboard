# Fixture API contract

The server and client share Zod contracts in [shared/contracts.ts](../shared/contracts.ts). The fixture server runs on port 4174 in development and alongside the production frontend on port 4173.

| Method and path                        | Response                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| GET /api/bookings                      | An envelope with data and pagination (page, pageSize, total and totalPages)    |
| GET /api/bookings/:id                  | Booking record                                                                 |
| PATCH /api/bookings/:id                | Authoritative updated booking after accepting a JSON object with status        |
| GET /api/dashboard/summary             | Total, counts by status, completed revenue, average value, and provider totals |
| GET /api/dashboard/trends              | Daily count and completed revenue buckets, including zero days                 |
| GET /api/dashboard/status-distribution | Counts by status                                                               |
| GET /api/providers                     | Provider IDs, names, cities, and statuses                                      |

Booking amounts and revenue are INR minor units. Average value rounds once to the nearest minor unit. Booking schedule dates are UTC calendar dates and creation timestamps are UTC ISO instants.

List parameters are page (one-based), pageSize (10, 20, 50, or 100), search (up to 100 characters), status, providerId, startDate, endDate, sortBy, and sortOrder. Search matches booking number or customer name without case sensitivity. Dates are inclusive. Sorting supports scheduledDate, amountMinor and status, ascending or descending, with booking ID as a tie-breaker. The default is newest scheduled date first. Out-of-range pages return an empty array with authoritative totals. Totals are zero for filters that match no records.

Dashboard endpoints accept the same search, status, provider and date filters. Trend range accepts 7, 30 or 90 days and ends at the selected end date or 28 November 2026, inclusive. The UI labels this additional window. All errors use an error object containing a message. Invalid parameters return 400, missing resources 404, unsupported methods 405, oversized mutation requests 413, and unexpected failures 500.

The client consumes the query signal through fetch and combines it with an eight-second timeout. The fixture handler avoids writing to disconnected responses. Its synchronous filtering work completes once it starts.
