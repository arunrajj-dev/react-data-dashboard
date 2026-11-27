import { AlertCircle, Inbox } from 'lucide-react'
export function Feedback({
  pending,
  error,
  empty,
  retry,
  label,
}: {
  pending?: boolean
  error?: Error | null
  empty?: boolean
  retry?: () => unknown
  label: string
}) {
  if (pending)
    return (
      <div className="feedback" role="status">
        <span className="spinner" />
        Loading {label}…
      </div>
    )
  if (error)
    return (
      <div className="feedback" role="alert">
        <AlertCircle size={20} />
        <span>{error.message}</span>
        {retry && <button onClick={() => void retry()}>Retry {label}</button>}
      </div>
    )
  if (empty)
    return (
      <div className="feedback" role="status">
        <Inbox size={21} />
        No {label} match these filters.
      </div>
    )
  return null
}
