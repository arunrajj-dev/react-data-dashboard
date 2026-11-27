const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})
const integer = new Intl.NumberFormat('en-IN')
const date = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export const money = (minor: number) => currency.format(minor / 100)
export const number = (value: number) => integer.format(value)
export const formatDate = (value: string) => date.format(new Date(value))
