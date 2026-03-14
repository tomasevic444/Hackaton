import { useState } from 'react'
import './RequestMeetupModal.css'

function RequestMeetupModal({ isOpen, onClose, attendee, suggestedTimeSlots = [], hasPersonalizedPlan = false, onSuccess }) {
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!attendee || !selectedSlot) {
      setError(selectedSlot ? 'Something went wrong' : 'Please choose a time slot')
      return
    }
    setError('')
    setLoading(true)
    try {
      const currentUser = JSON.parse(localStorage.getItem('community-day-attendee-session') || '{}')
      const res = await fetch('/api/meetup-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterAttendeeId: currentUser.id,
          targetAttendeeId: attendee.id,
          suggestedTime: selectedSlot.timeRange,
          note: note.trim() || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send request')
      }
      onSuccess?.(data)
      onClose()
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setSelectedSlot(null)
    setNote('')
    setError('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="request-meetup-overlay" onClick={handleClose}>
      <div className="request-meetup-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="request-meetup-header">
          <h2 className="request-meetup-title">Request Meetup</h2>
          {attendee && (
            <p className="request-meetup-subtitle">with {attendee.full_name}</p>
          )}
          <button
            type="button"
            className="request-meetup-close"
            onClick={handleClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="request-meetup-body">
          <div className="request-meetup-slots">
            <p className="request-meetup-slots-label">Choose a time slot</p>
            <p className="request-meetup-slots-hint">
              {hasPersonalizedPlan
                ? 'Based on your plan and open event slots'
                : 'Based on the event schedule'}
            </p>
            {suggestedTimeSlots.map((slot) => (
              <button
                key={slot.timeRange}
                type="button"
                className={`request-meetup-slot-btn ${selectedSlot?.timeRange === slot.timeRange ? 'request-meetup-slot-btn-selected' : ''}`}
                onClick={() => setSelectedSlot(slot)}
              >
                <span className="request-meetup-time">{slot.timeRange}</span>
                <span className="request-meetup-note">{slot.note}</span>
              </button>
            ))}
          </div>

          <div className="request-meetup-field">
            <label htmlFor="meetup-note">Add a note (optional)</label>
            <textarea
              id="meetup-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Would love to discuss POS integrations…"
              rows={3}
              maxLength={200}
              disabled={loading}
            />
          </div>

          {error && <p className="request-meetup-error" role="alert">{error}</p>}

          <div className="request-meetup-actions">
            <button
              type="submit"
              className="request-meetup-btn request-meetup-btn-primary"
              disabled={loading}
            >
              {loading ? 'Sending…' : 'Send request'}
            </button>
            <button
              type="button"
              className="request-meetup-btn request-meetup-btn-secondary"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default RequestMeetupModal
