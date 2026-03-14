import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  getRecommendedSession,
  getSessionRecommendationReason,
  getTopAttendees,
  getAttendeeMatchReason,
  getBestNetworkingSlot,
} from '../utils/recommendations'
import { useAuth } from '../context/AuthContext'
import { usePreferences } from '../context/PreferencesContext'
import { getSavedAttendeeIds, getSavedSessionIds } from '../utils/savedPlan'
import { getCopilotPrompts, getCopilotAnswer } from '../utils/copilotAnswers'
import { getHappeningNowStatus } from '../utils/happeningNow'
import PreferencesModal from '../components/PreferencesModal'
import './HomePage.css'

function AskCopilot({
  profile,
  sessions,
  attendees,
  recommendedSession,
  topPeople,
  networkingSlot,
  savedCount,
}) {
  const [expanded, setExpanded] = useState(false)
  const [activePromptId, setActivePromptId] = useState(null)
  const prompts = getCopilotPrompts()

  const context = {
    profile,
    sessions,
    attendees,
    recommendedSession,
    topPeople,
    networkingSlot,
    savedCount,
  }

  const answer = activePromptId ? getCopilotAnswer(activePromptId, context) : null

  const handlePromptClick = (id) => {
    setActivePromptId((prev) => (prev === id ? null : id))
  }

  return (
    <section className="home-section home-copilot-section">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="home-copilot-trigger"
        aria-expanded={expanded}
      >
        <span>Ask Copilot</span>
        <span className="home-copilot-chevron">{expanded ? '−' : '+'}</span>
      </button>
      {expanded && (
        <div className="home-copilot-card">
          <p className="home-copilot-helper">Quick answers based on your interests</p>
          <div className="home-copilot-chips">
            {prompts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePromptClick(p.id)}
                className={`home-copilot-chip ${activePromptId === p.id ? 'home-copilot-chip-active' : ''}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {answer && (
            <div className="home-copilot-response">
              <p className="home-copilot-response-text">{answer.text}</p>
              {answer.cta && (
                <Link to={answer.cta.to} className="home-copilot-cta">
                  {answer.cta.label} →
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function HomePage() {
  const { attendee } = useAuth()
  const { profile } = usePreferences()
  const [sessions, setSessions] = useState([])
  const [attendees, setAttendees] = useState([])
  const [meetupRequests, setMeetupRequests] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [prefsOpen, setPrefsOpen] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/sessions').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch('/api/attendees').then((r) => (r.ok ? r.json() : [])).catch(() => []),
      attendee?.id
        ? fetch(`/api/meetup-requests/${attendee.id}`).then((r) => (r.ok ? r.json() : [])).catch(() => [])
        : Promise.resolve([]),
      attendee?.id
        ? fetch(`/api/notifications/${attendee.id}`).then((r) => (r.ok ? r.json() : [])).catch(() => [])
        : Promise.resolve([]),
    ])
      .then(([sess, att, meetups, notifs]) => {
        setSessions(Array.isArray(sess) ? sess : [])
        setAttendees(Array.isArray(att) ? att : [])
        setMeetupRequests(Array.isArray(meetups) ? meetups : [])
        setNotifications(Array.isArray(notifs) ? notifs : [])
      })
      .catch(() => {
        setSessions([])
        setAttendees([])
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="home-page">
        <div className="app-loading">Preparing your personalized plan…</div>
      </div>
    )
  }

  const recommendedSession = getRecommendedSession(sessions, profile)
  const otherAttendees = attendees.filter((a) => a && String(a.id) !== String(attendee?.id))
  const topPeople = getTopAttendees(otherAttendees, profile, 1)
  const bestPerson = topPeople[0]
  const networkingSlot = getBestNetworkingSlot(sessions)

  const myMeetups = (meetupRequests || []).filter(
    (m) => String(m.requester_attendee_id) === String(attendee?.id) || String(m.target_attendee_id) === String(attendee?.id)
  )
  const happeningNow = getHappeningNowStatus(sessions, myMeetups, recommendedSession)
  const meetupCount = (meetupRequests || []).filter((m) => String(m.requester_attendee_id) === String(attendee?.id)).length

  const hasContent = recommendedSession || topPeople.length > 0 || networkingSlot

  if (!hasContent) {
    return (
      <div className="home-page">
        <PreferencesModal isOpen={prefsOpen} onClose={() => setPrefsOpen(false)} />
        <header className="home-hero">
          <div className="home-hero-atmosphere" aria-hidden="true">
            <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" className="home-hero-orbital">
              <defs>
                <linearGradient id="hero-line-empty" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                  <stop offset="50%" stopColor="rgba(255,255,255,0.12)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              </defs>
              <ellipse cx="200" cy="120" rx="220" ry="100" fill="none" stroke="url(#hero-line-empty)" strokeWidth="0.6" opacity="0.7" />
              <ellipse cx="200" cy="120" rx="160" ry="72" fill="none" stroke="url(#hero-line-empty)" strokeWidth="0.45" opacity="0.5" />
            </svg>
          </div>
          <div className="home-hero-inner">
            <h1 className="home-title">Community Day</h1>
            <p className="home-hero-tagline">AI-powered guidance for your event</p>
            <button
              type="button"
              className="home-prefs-btn"
              onClick={() => setPrefsOpen(true)}
              aria-label="Customize preferences"
            >
              Customize
            </button>
          </div>
        </header>
        <div className="app-empty">
          <p>No sessions or attendees available yet.</p>
          <p className="app-empty-hint">Pull to refresh or check your connection.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="home-page">
      {/* 1. Hero - cinematic mission-control */}
      <header className="home-hero">
        <div className="home-hero-atmosphere" aria-hidden="true">
          <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" className="home-hero-orbital">
            <defs>
              <linearGradient id="hero-line" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                <stop offset="50%" stopColor="rgba(255,255,255,0.12)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0)" />
              </linearGradient>
            </defs>
            <ellipse cx="200" cy="120" rx="220" ry="100" fill="none" stroke="url(#hero-line)" strokeWidth="0.6" opacity="0.7" />
            <ellipse cx="200" cy="120" rx="160" ry="72" fill="none" stroke="url(#hero-line)" strokeWidth="0.45" opacity="0.5" />
            <path d="M 0 100 Q 200 60 400 100" fill="none" stroke="rgba(34, 211, 238, 0.15)" strokeWidth="0.5" />
          </svg>
        </div>
        <div className="home-hero-inner">
          <h1 className="home-title">Community Day</h1>
          <p className="home-hero-tagline">AI-powered guidance for your event</p>
          <div className="home-hero-summary">
            {profile.role} · {profile.goal}
          </div>
          <button
            type="button"
            className="home-prefs-btn"
            onClick={() => setPrefsOpen(true)}
            aria-label="Customize preferences"
          >
            Customize
          </button>
        </div>
      </header>

      <PreferencesModal isOpen={prefsOpen} onClose={() => setPrefsOpen(false)} />

      {/* 1b. Happening Now / Next Up */}
      <section className="home-section home-happening-now">
        <Link
          to={
            happeningNow.sessionId
              ? `/session/${happeningNow.sessionId}`
              : happeningNow.personId
                ? `/person/${happeningNow.personId}`
                : '/agenda'
          }
          className="home-happening-card"
        >
          <span className="home-happening-label">{happeningNow.label}</span>
          <h3 className="home-happening-title">{happeningNow.title}</h3>
          {happeningNow.time && (
            <p className="home-happening-time">{happeningNow.time}</p>
          )}
          {happeningNow.room && (
            <p className="home-happening-meta">{happeningNow.room}</p>
          )}
          {happeningNow.minsUntil !== undefined && happeningNow.minsUntil >= 0 && happeningNow.minsUntil <= 60 && (
            <p className="home-happening-soon">in {happeningNow.minsUntil} min</p>
          )}
        </Link>
      </section>

      {/* 2. Your best next move - dominant focal point */}
      {recommendedSession && (
        <section className="home-section home-section-featured">
          <h2 className="home-section-label">Your best next move</h2>
          <Link to="/agenda" className="home-card home-card-hero">
            <span className="home-badge home-badge-hero">✦ AI Pick</span>
            <h3 className="home-card-hero-title">{recommendedSession.title}</h3>
            <p className="home-card-hero-meta">
              {recommendedSession.start_time} – {recommendedSession.end_time} · {recommendedSession.room}
            </p>
            <p className="home-card-hero-reason">
              {getSessionRecommendationReason(recommendedSession, profile)}
            </p>
            <span className="home-cta home-cta-primary">Open agenda →</span>
          </Link>
        </section>
      )}

      {/* 3. Two compact supporting cards */}
      {(bestPerson || networkingSlot) && (
        <div className={`home-supporting-row ${bestPerson && networkingSlot ? '' : 'home-supporting-single'}`}>
          {bestPerson && (
            <section className="home-section home-section-compact">
              <h2 className="home-section-label">People worth meeting</h2>
              <Link to={`/person/${bestPerson.id}`} className="home-card home-person-card-compact">
                <span className="home-badge home-badge-subtle">Best match</span>
                <h4 className="home-person-name">{bestPerson.full_name}</h4>
                <p className="home-person-role">{bestPerson.role} · {bestPerson.company}</p>
                <p className="home-person-reason">{getAttendeeMatchReason(bestPerson, profile)}</p>
                <span className="home-person-cta">See why →</span>
              </Link>
            </section>
          )}
          {networkingSlot && (
            <section className="home-section home-section-compact">
              <h2 className="home-section-label">Best moment to connect</h2>
              <Link to="/agenda" className="home-card home-networking-card-compact">
                <span className="home-networking-badge">◇</span>
                <p className="home-networking-time-compact">
                  {networkingSlot.startTime} – {networkingSlot.endTime}
                </p>
                <p className="home-networking-reason-compact">Ideal window after main sessions</p>
              </Link>
            </section>
          )}
        </div>
      )}

      {/* 4. Quick actions + View My Plan */}
      <div className="home-quick-actions">
        <Link to="/agenda" className="home-quick-btn">Full agenda</Link>
        <Link to="/people" className="home-quick-btn">All people</Link>
        <Link to="/plan" className="home-quick-btn home-quick-plan">
          View My Plan
          {(getSavedSessionIds(attendee?.id).length + getSavedAttendeeIds(attendee?.id).length + meetupCount) > 0 && (
            <span className="home-plan-badge">
              {getSavedSessionIds(attendee?.id).length + getSavedAttendeeIds(attendee?.id).length + meetupCount}
            </span>
          )}
        </Link>
      </div>

      {/* 5. Activity feed */}
      {notifications.length > 0 && (
        <section className="home-section home-activity-section">
          <h2 className="home-section-label">Activity</h2>
          <ul className="home-activity-list">
            {notifications.slice(0, 8).map((n) => (
              <li key={n.id} className={`home-activity-item home-activity-${n.type}`}>
                {n.related_item_type === 'session' && n.related_item_id ? (
                  <Link to={`/session/${n.related_item_id}`} className="home-activity-link">
                    <span className="home-activity-message">{n.message}</span>
                  </Link>
                ) : n.related_item_type === 'person' && n.related_item_id ? (
                  <Link to={`/person/${n.related_item_id}`} className="home-activity-link">
                    <span className="home-activity-message">{n.message}</span>
                  </Link>
                ) : (
                  <span className="home-activity-message">{n.message}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 6. Ask Copilot - compact, lower priority */}
      <AskCopilot
        profile={profile}
        sessions={sessions}
        attendees={attendees}
        recommendedSession={recommendedSession}
        topPeople={topPeople}
        networkingSlot={networkingSlot}
        savedCount={getSavedSessionIds(attendee?.id).length + getSavedAttendeeIds(attendee?.id).length}
      />
    </div>
  )
}

export default HomePage
