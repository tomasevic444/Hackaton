import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  getRecommendedSession,
  getSessionRelevance,
  getTags,
  truncateDescription,
} from '../utils/recommendations'
import { usePreferences } from '../context/PreferencesContext'
import './AgendaPage.css'

function AgendaPage() {
  const { profile } = usePreferences()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    setError(null)
    fetch('/api/sessions')
      .then((r) => (r.ok ? r.json() : []))
      .then((sess) => setSessions(Array.isArray(sess) ? sess : []))
      .catch((err) => {
        setError(err?.message || 'Failed to load')
        setSessions([])
      })
      .finally(() => setLoading(false))
  }, [retry])

  if (loading) {
    return (
      <div className="agenda-page">
        <div className="app-loading">Loading your schedule…</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="agenda-page">
        <div className="app-error">
          <p>We couldn't load your schedule. {error}</p>
          <button type="button" onClick={() => setRetry((r) => r + 1)} className="app-error-retry">
            Try again
          </button>
        </div>
      </div>
    )
  }

  const recommendedSession = getRecommendedSession(sessions, profile)

  return (
    <div className="agenda-page">
      <header className="agenda-header">
        <h1 className="agenda-title">Agenda</h1>
        <p className="agenda-subtitle">Your personalized schedule—sessions that matter to you</p>
      </header>

      {sessions.length === 0 ? (
        <div className="app-empty">
          <p>No sessions scheduled yet.</p>
        </div>
      ) : (
      <ul className="agenda-timeline">
        {sessions.map((session) => {
          const relevance = getSessionRelevance(session, profile, recommendedSession?.id)
          return (
            <li key={session.id} className="agenda-timeline-item">
              <div className="agenda-time-marker">
                <span className="agenda-time">{session.start_time}</span>
              </div>
              <Link
                to={`/session/${session.id}`}
                className={`agenda-session-card ${relevance.badge === 'Networking' ? 'agenda-session-networking' : ''}`}
              >
                {relevance.badge && (
                  <span className={`agenda-badge agenda-badge-${relevance.badge.toLowerCase().replace(/\s+/g, '-')}`}>
                    {relevance.badge}
                  </span>
                )}
                <h3 className="agenda-session-title">{session.title}</h3>
                <p className="agenda-session-meta">
                  {session.start_time} – {session.end_time} · {session.room}
                </p>
                <p className="agenda-session-speaker">{session.speaker}</p>
                <p className="agenda-session-desc">{truncateDescription(session.description, 90)}</p>
                <div className="agenda-tags">
                  {getTags(session.tags, 3).map((tag) => (
                    <span key={tag} className="agenda-tag">{tag}</span>
                  ))}
                </div>
                {relevance.reason && (
                  <p className="agenda-session-reason">{relevance.reason}</p>
                )}
                <span className="agenda-card-cta">Session details →</span>
              </Link>
            </li>
          )
        })}
      </ul>
      )}
    </div>
  )
}

export default AgendaPage
