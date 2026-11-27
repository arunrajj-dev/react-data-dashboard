import { z } from 'zod'
export const statusSchema = z.enum([
  'pending',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
])
export type Status = z.infer<typeof statusSchema>
export const statuses = statusSchema.options
export const labels: Record<Status, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}
export const providerSchema = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  status: z.enum(['active', 'inactive']),
})
export interface Technician {
  id: string
  name: string
  providerId: string
  status: 'active' | 'inactive'
}
export const bookingSchema = z.object({
  id: z.string(),
  bookingNumber: z.string(),
  customerName: z.string(),
  providerId: z.string(),
  providerName: z.string(),
  technicianName: z.string(),
  serviceType: z.string(),
  scheduledDate: z.iso.date(),
  status: statusSchema,
  amountMinor: z.number().int().nonnegative(),
  currency: z.literal('INR'),
  createdAt: z.iso.datetime(),
})
export type Booking = z.infer<typeof bookingSchema>
export const dateSchema = z.iso.date()
export const pageSizes = [10, 20, 50, 100]
const filterFields = {
  search: z.string().trim().max(100).default(''),
  status: statusSchema.optional(),
  providerId: z
    .string()
    .regex(/^p[1-6]$/)
    .optional(),
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
}
export const filtersSchema = z
  .strictObject(filterFields)
  .refine(
    (v) => !v.startDate || !v.endDate || v.startDate <= v.endDate,
    'Start date must precede end date',
  )
export type Filters = z.infer<typeof filtersSchema>
export const sortField = z.enum(['scheduledDate', 'amountMinor', 'status'])
export const sortDirection = z.enum(['asc', 'desc'])
export const listSchema = z
  .strictObject({
    ...filterFields,
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
    pageSize: z.coerce
      .number()
      .refine((n) => pageSizes.includes(n))
      .default(20),
    sortBy: sortField.default('scheduledDate'),
    sortOrder: sortDirection.default('desc'),
  })
  .refine(
    (v) => !v.startDate || !v.endDate || v.startDate <= v.endDate,
    'Start date must precede end date',
  )
export type ListParams = z.infer<typeof listSchema>
export const pageSchema = z.object({
  data: z.array(bookingSchema),
  pagination: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  }),
})
export const countsSchema = z.object({
  pending: z.number(),
  confirmed: z.number(),
  in_progress: z.number(),
  completed: z.number(),
  cancelled: z.number(),
})
export const summarySchema = z.object({
  total: z.number(),
  counts: countsSchema,
  revenueMinor: z.number().int(),
  averageMinor: z.number().int(),
  providers: z.array(
    z.object({
      name: z.string(),
      total: z.number(),
      revenueMinor: z.number().int(),
    }),
  ),
})
export const trendSchema = z.array(
  z.object({
    date: dateSchema,
    count: z.number(),
    revenueMinor: z.number().int(),
  }),
)
export const patchSchema = z.object({ status: statusSchema }).strict()
export const rangeSchema = z.coerce
  .number()
  .refine((n) => [7, 30, 90].includes(n))
  .default(30)
export function queryString(params: object) {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== '',
  )
  return new URLSearchParams(
    entries.map(([key, value]) => [key, String(value)]),
  ).toString()
}
