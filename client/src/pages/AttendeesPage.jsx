import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { getAttendeeMatchReason, getAttendeeMatchDetails } from '../utils/recommendations'
import './AttendeesPage.css'

function getInitials(name) {
  if (!name || typeof name !== 'string') return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return (parts[0]?.[0] || '?').toUpperCase()
}

function AttendeesPage() {
  const { attendee: currentUser } = useAuth()
  const { profile } = usePreferences()
  const [attendees, setAttendees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    setError(null)
    fetch('/api/attendees')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setAttendees(Array.isArray(data) ? data : []))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [retry])

  if (loading) return <div className="attendees-page"><div className="app-loading">Loading people…</div></div>
  if (error) return (
    <div className="attendees-page">
      <div className="app-error">
        <p>We couldn't load the attendee list.</p>
        <button type="button" onClick={() => setRetry((r) => r + 1)} className="app-error-retry">Try again</button>
      </div>
    </div>
  )

  const filtered = attendees.filter((a) => a && String(a.id) !== String(currentUser?.id))

  return (
    <div className="attendees-page">
      <h2>People</h2>
      <p className="attendees-subtitle">Browse attendees and find your best matches.</p>

      {filtered.length === 0 ? (
        <div className="app-empty"><p>No attendees available yet.</p></div>
      ) : (
      <ul className="attendee-list">
        {filtered.map((attendee) => {
          const matchDetails = getAttendeeMatchDetails(attendee, profile, [])
          const relevance = getAttendeeMatchReason(attendee, profile)
          return (
            <li key={attendee.id}>
              <Link to={`/person/${attendee.id}`} className="attendee-card">
                <div className="attendee-card-avatar">
                  <span className="attendee-card-initials">{getInitials(attendee.full_name)}</span>
                </div>
                <div className="attendee-card-body">
                  <h3 className="attendee-card-name">{attendee.full_name}</h3>
                  <p className="attendee-card-role">{attendee.role} · {attendee.company}</p>
                  <p className="attendee-card-relevance">{relevance}</p>
                  <div className="attendee-card-footer">
                    <span className={`attendee-badge attendee-badge-${matchDetails.matchLevel.toLowerCase().replace(/\s+/g, '-')}`}>
                      {matchDetails.matchLevel}
                    </span>
                    <span className="attendee-card-cta">See why</span>
                  </div>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
      )}
    </div>
  )
}

export default AttendeesPage
