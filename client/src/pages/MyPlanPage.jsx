import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getSavedAttendeeIds, getSavedSessionIds } from '../utils/savedPlan'
import './MyPlanPage.css'

function matchId(a, b) {
  if (a == null || b == null) return false
  return String(a) === String(b)
}

function MyPlanPage() {
  const location = useLocation()
  const { attendee } = useAuth()
  const [sessions, setSessions] = useState([])
  const [attendees, setAttendees] = useState([])
  const [meetupRequests, setMeetupRequests] = useState([])
  const [savedSessionIds, setSavedSessionIds] = useState(() => getSavedSessionIds(attendee?.id))
  const [savedAttendeeIds, setSavedAttendeeIds] = useState(() => getSavedAttendeeIds(attendee?.id))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const ids = [getSavedSessionIds(attendee?.id), getSavedAttendeeIds(attendee?.id)]
    setSavedSessionIds(ids[0])
    setSavedAttendeeIds(ids[1])
  }, [location.pathname, attendee?.id])

  useEffect(() => {
    if (location.pathname !== '/plan') return
    setLoading(true)
    Promise.all([
      fetch('/api/sessions').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/attendees').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      attendee?.id
        ? fetch(`/api/meetup-requests/${attendee.id}`).then((r) => (r.ok ? r.json() : [])).catch(() => [])
        : Promise.resolve([]),
    ])
      .then(([sess, att, meetups]) => {
        setSessions(Array.isArray(sess) ? sess : [])
        setAttendees(Array.isArray(att) ? att : [])
        setMeetupRequests(Array.isArray(meetups) ? meetups : [])
      })
      .catch(() => {
        setSessions([])
        setAttendees([])
        setMeetupRequests([])
      })
      .finally(() => setLoading(false))
  }, [location.pathname, attendee?.id])

  const savedSessions = savedSessionIds
    .map((id) => sessions.find((s) => s && matchId(s.id, id)))
    .filter(Boolean)
  const savedPeople = savedAttendeeIds
    .map((id) => attendees.find((a) => a && matchId(a.id, id)))
    .filter(Boolean)

  const myMeetups = meetupRequests.filter(
    (r) => String(r.requester_attendee_id) === String(attendee?.id)
  )
  const incomingMeetups = meetupRequests.filter(
    (r) => String(r.target_attendee_id) === String(attendee?.id)
  )
  const incomingPending = incomingMeetups.filter((r) => r.status === 'pending')

  const total = savedSessions.length + savedPeople.length + myMeetups.length + incomingMeetups.length

  const updateMeetupStatus = async (requestId, status) => {
    try {
      const res = await fetch(`/api/meetup-requests/${requestId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, targetAttendeeId: attendee?.id }),
      })
      if (!res.ok) return
      const updated = await res.json()
      setMeetupRequests((prev) =>
        prev.map((m) => (m.id === requestId ? updated : m))
      )
    } catch {
      // ignore
    }
  }

  if (loading) {
    return (
      <div className="my-plan-page">
        <div className="app-loading">Loading your plan…</div>
      </div>
    )
  }

  return (
    <div className="my-plan-page">
      <header className="my-plan-header">
        <h1 className="my-plan-title">My Plan</h1>
        <p className="my-plan-subtitle">
          {total === 0
            ? "Sessions, meetups, and connections you've saved"
            : [
                incomingMeetups.length && `${incomingMeetups.length} incoming`,
                savedSessions.length && `${savedSessions.length} session${savedSessions.length !== 1 ? 's' : ''}`,
                myMeetups.length && `${myMeetups.length} meetup${myMeetups.length !== 1 ? 's' : ''}`,
                savedPeople.length && `${savedPeople.length} connection${savedPeople.length !== 1 ? 's' : ''}`,
              ]
                .filter(Boolean)
                .join(' · ')}
        </p>
      </header>

      {total === 0 ? (
        <div className="my-plan-empty">
          <p className="my-plan-empty-text">Save sessions, request meetups, and add connections</p>
          <p className="my-plan-empty-hint">Use "Request Meetup" or "Add to My Plan" on any person detail page</p>
          <div className="my-plan-empty-actions">
            <Link to="/agenda" className="my-plan-empty-btn">Browse agenda</Link>
            <Link to="/people" className="my-plan-empty-btn my-plan-empty-btn-secondary">Browse people</Link>
          </div>
        </div>
      ) : (
        <div className="my-plan-content">
          {incomingMeetups.length > 0 && (
            <section className="my-plan-section">
              <h2 className="my-plan-section-label">Incoming meetup requests</h2>
              <ul className="my-plan-list">
                {incomingMeetups.map((m) => (
                  <li key={m.id}>
                    <div className="my-plan-item my-plan-item-incoming">
                      <Link to={`/person/${m.requester_attendee_id}`} className="my-plan-incoming-link">
                        <span className="my-plan-item-title">{m.requester_name}</span>
                        <span className="my-plan-item-time">{m.suggested_time}</span>
                        {m.note && (
                          <span className="my-plan-item-meta my-plan-meetup-note">{m.note}</span>
                        )}
                      </Link>
                      <span className={`my-plan-meetup-badge my-plan-meetup-badge-${m.status}`}>
                        {m.status === 'confirmed' ? 'Confirmed' : m.status === 'declined' ? 'Declined' : 'Pending'}
                      </span>
                      {m.status === 'pending' && (
                        <div className="my-plan-incoming-actions">
                          <button
                            type="button"
                            className="my-plan-incoming-btn my-plan-incoming-accept"
                            onClick={() => updateMeetupStatus(m.id, 'confirmed')}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            className="my-plan-incoming-btn my-plan-incoming-decline"
                            onClick={() => updateMeetupStatus(m.id, 'declined')}
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {myMeetups.length > 0 && (
            <section className="my-plan-section">
              <h2 className="my-plan-section-label">Planned meetups</h2>
              <ul className="my-plan-list">
                {myMeetups.map((m) => (
                  <li key={m.id}>
                    <Link to={`/person/${m.target_attendee_id}`} className="my-plan-item my-plan-item-meetup">
                      <span className="my-plan-item-time">{m.suggested_time}</span>
                      <span className="my-plan-item-title">{m.target_name}</span>
                      <span className={`my-plan-meetup-badge my-plan-meetup-badge-${m.status}`}>
                        {m.status === 'confirmed' ? 'Confirmed' : m.status === 'declined' ? 'Declined' : 'Pending'}
                      </span>
                      {m.note && (
                        <span className="my-plan-item-meta my-plan-meetup-note">{m.note}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {savedSessions.length > 0 && (
            <section className="my-plan-section">
              <h2 className="my-plan-section-label">Saved sessions</h2>
              <ul className="my-plan-list">
                {savedSessions.map((session) => (
                  <li key={session.id}>
                    <Link to={`/session/${session.id}`} className="my-plan-item my-plan-item-session">
                      <span className="my-plan-item-time">{session.start_time} – {session.end_time}</span>
                      <span className="my-plan-item-title">{session.title}</span>
                      {session.room && (
                        <span className="my-plan-item-meta">{session.room}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {savedPeople.length > 0 && (
            <section className="my-plan-section">
              <h2 className="my-plan-section-label">Saved connections</h2>
              <ul className="my-plan-list">
                {savedPeople.map((person) => (
                  <li key={person.id}>
                    <Link to={`/person/${person.id}`} className="my-plan-item my-plan-item-person">
                      <span className="my-plan-item-title">{person.full_name}</span>
                      <span className="my-plan-item-meta">{person.role} · {person.company}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}

export default MyPlanPage
