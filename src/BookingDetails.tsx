import { useEffect, useRef, useState } from 'react'
import { useIsMutating } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { labels, statuses, type Status } from '../shared/contracts'
import { useBookingDetails, useStatusUpdate } from './api'
import { Feedback } from './Feedback'
import { formatDate, money } from './format'
export function BookingDetails({
  id,
  onClose,
}: {
  id: string
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const query = useBookingDetails(id)
  const mutation = useStatusUpdate(id)
  const saving =
    useIsMutating({ mutationKey: ['booking-status', id], exact: true }) > 0
  const [draft, setDraft] = useState<Status>()
  const booking = query.data
  useEffect(() => {
    const dialog = ref.current!
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="details-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          event.clientX < event.currentTarget.getBoundingClientRect().left
        )
          onClose()
      }}
    >
      <div className="drawer-heading">
        <div>
          <h2 id="details-title">Booking details</h2>
          <p>{booking?.bookingNumber}</p>
        </div>
        <button
          className="icon"
          aria-label="Close booking details"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      <Feedback
        pending={query.isPending}
        error={query.error}
        retry={query.refetch}
        label="booking details"
      />
      {booking && (
        <>
          <dl>
            {[
              ['Customer', booking.customerName],
              ['Provider', booking.providerName],
              ['Technician', booking.technicianName],
              ['Service', booking.serviceType],
              ['Scheduled', formatDate(booking.scheduledDate)],
              ['Created', formatDate(booking.createdAt)],
              ['Amount', money(booking.amountMinor)],
              ['Current status', labels[booking.status]],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (draft && draft !== booking.status && !saving) {
                mutation.mutate(draft)
                setDraft(undefined)
              }
            }}
          >
            <label>
              Change status
              <select
                value={draft ?? booking.status}
                disabled={saving}
                onChange={(event) => setDraft(event.target.value as Status)}
              >
                {statuses.map((status) => (
                  <option value={status} key={status}>
                    {labels[status]}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="primary"
              disabled={saving || !draft || draft === booking.status}
            >
              Save status
            </button>
          </form>
          {saving && <p role="status">Saving status…</p>}
          {mutation.isError && (
            <p className="error-text" role="alert">
              {mutation.error.message} The previous status was restored.
            </p>
          )}
          {mutation.isSuccess && <p role="status">Booking status updated.</p>}
        </>
      )}
    </dialog>
  )
}
