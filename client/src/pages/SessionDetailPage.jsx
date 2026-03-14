import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  getSessionRelevance,
  getRecommendedSession,
  getTags,
} from '../utils/recommendations'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { isSessionSaved, toggleSession } from '../utils/savedPlan'
import { logActivity } from '../utils/activity'
import './SessionDetailPage.css'

function SessionDetailPage() {
  const { id } = useParams()
  const { attendee } = useAuth()
  const { profile } = usePreferences()
  const [session, setSession] = useState(null)
  const [allSessions, setAllSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [savedFeedback, setSavedFeedback] = useState(false)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    setSaved(isSessionSaved(id))
    Promise.all([
      fetch(`/api/sessions/${id}`).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/sessions').then((r) => r.json()).catch(() => []),
    ])
      .then(([sess, sessionsList]) => {
        setSession(sess)
        setAllSessions(Array.isArray(sessionsList) ? sessionsList : [])
      })
      .catch(() => setSession(null))
      .finally(() => setLoading(false))
  }, [id, attendee?.id])

  const handleSaveToPlan = () => {
    if (!id) return
    const nowSaved = toggleSession(id, attendee?.id)
    setSaved(nowSaved)
    if (nowSaved) {
      setSavedFeedback(true)
      setTimeout(() => setSavedFeedback(false), 2000)
      logActivity(attendee?.id, 'session_saved', `You saved ${session?.title || 'a session'}`, 'session', id)
    }
  }

  if (loading) {
    return (
      <div className="session-detail-page">
        <div className="app-loading">Loading session details…</div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="session-detail-page">
        <h2>We couldn't find this session</h2>
        <Link to="/agenda" className="session-detail-back">← Back to Agenda</Link>
      </div>
    )
  }

  const recommendedSession = getRecommendedSession(allSessions, profile)
  const relevance = getSessionRelevance(session, profile, recommendedSession?.id)

  return (
    <div className="session-detail-page">
      <Link to="/agenda" className="session-detail-back">← Back to Agenda</Link>

      <header className="session-detail-header">
        {relevance.badge && (
          <span className={`session-detail-badge session-detail-badge-${relevance.badge.toLowerCase().replace(/\s+/g, '-')}`}>
            {relevance.badge}
          </span>
        )}
        <h1 className="session-detail-title">{session.title}</h1>
        <p className="session-detail-time">
          {session.start_time} – {session.end_time}
        </p>
        <p className="session-detail-meta">{session.room} · {session.speaker}</p>
      </header>

      <div className="session-detail-body">
        <h3 className="session-detail-label">Description</h3>
        <p className="session-detail-desc">{session.description}</p>

        <h3 className="session-detail-label">Tags</h3>
        <div className="session-detail-tags">
          {getTags(session.tags).map((tag) => (
            <span key={tag} className="session-detail-tag">{tag}</span>
          ))}
        </div>

        {relevance.reason && (
          <>
            <h3 className="session-detail-label">Why this session fits you</h3>
            <p className="session-detail-reason">{relevance.reason}</p>
          </>
        )}
      </div>

      <div className="session-detail-actions">
        <Link to="/agenda" className="session-detail-btn session-detail-btn-primary">
          Back to agenda
        </Link>
        <button
          type="button"
          onClick={handleSaveToPlan}
          className={`session-detail-btn session-detail-btn-secondary ${saved ? 'session-detail-btn-saved' : ''}`}
        >
          {savedFeedback ? '✓ Added to your plan' : saved ? '✓ In your plan' : 'Add to My Plan'}
        </button>
      </div>
    </div>
  )
}

export default SessionDetailPage
