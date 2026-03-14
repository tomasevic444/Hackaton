import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getAttendeeMatchDetails, getTags } from '../utils/recommendations'
import { useAuth } from '../context/AuthContext'
import { isAttendeeSaved, toggleAttendee, getSavedSessionIds } from '../utils/savedPlan'
import { usePreferences } from '../context/PreferencesContext'
import { getPersonalizedMeetingSlots } from '../utils/suggestedMeetingTime'
import RequestMeetupModal from '../components/RequestMeetupModal'
import { logActivity } from '../utils/activity'
import './PersonDetailPage.css'

function PersonDetailPage() {
  const { id } = useParams()
  const { attendee: currentUser } = useAuth()
  const { profile } = usePreferences()
  const [attendee, setAttendee] = useState(null)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState(false)
  const [savedFeedback, setSavedFeedback] = useState(false)
  const [meetupRequest, setMeetupRequest] = useState(null)
  const [meetupRequests, setMeetupRequests] = useState([])
  const [meetupModalOpen, setMeetupModalOpen] = useState(false)
  const [meetupSuccessToast, setMeetupSuccessToast] = useState(false)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }
    setError(false)
    setLoading(true)
    setSaved(isAttendeeSaved(id, currentUser?.id))
    const normalizedId = String(id).trim() || id
    Promise.all([
      fetch(`/api/attendees/${normalizedId}`).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/sessions').then((r) => r.json()).catch(() => []),
    ])
      .then(([att, sess]) => {
        setAttendee(att)
        setSessions(Array.isArray(sess) ? sess : [])
      })
      .catch(() => {
        setAttendee(null)
        setError(true)
      })
      .finally(() => setLoading(false))
  }, [id, currentUser?.id, retry])

  useEffect(() => {
    if (!currentUser?.id) return
    fetch(`/api/meetup-requests/${currentUser.id}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        const arr = Array.isArray(list) ? list : []
        setMeetupRequests(arr)
        const mine = arr.find(
          (r) =>
            String(r.target_attendee_id) === String(id) &&
            String(r.requester_attendee_id) === String(currentUser.id)
        )
        setMeetupRequest(mine || null)
      })
      .catch(() => {
        setMeetupRequests([])
        setMeetupRequest(null)
      })
  }, [currentUser?.id, id])

  const handleSaveToPlan = () => {
    if (!id) return
    const nowSaved = toggleAttendee(id, currentUser?.id)
    setSaved(nowSaved)
    if (nowSaved) {
      setSavedFeedback(true)
      setTimeout(() => setSavedFeedback(false), 2000)
      logActivity(currentUser?.id, 'person_saved', `You saved ${attendee?.full_name || 'a connection'}`, 'person', id)
    }
  }

  const handleMeetupSuccess = () => {
    setMeetupRequest({ status: 'pending' })
    setMeetupSuccessToast(true)
    setTimeout(() => setMeetupSuccessToast(false), 3000)
  }

  const savedSessionIds = getSavedSessionIds(currentUser?.id)
  const confirmedMeetups = (meetupRequests || []).filter((m) => m.status === 'confirmed')
  const { slots: suggestedTimeSlots, hasPersonalizedPlan } = sessions.length
    ? getPersonalizedMeetingSlots({
        sessions,
        savedSessionIds,
        confirmedMeetups,
      })
    : { slots: [], hasPersonalizedPlan: false }

  if (loading) {
    return (
      <div className="person-detail-page">
        <div className="app-loading">Loading match details…</div>
      </div>
    )
  }

  if (!attendee) {
    return (
      <div className="person-detail-page">
        <h2>{error ? 'Something went wrong' : "We couldn't find this person"}</h2>
        <p className="person-detail-not-found-message">
          {error ? 'We had trouble loading this profile. Please try again.' : "The person you're looking for may not exist or the link may be incorrect."}
        </p>
        {error && (
          <button type="button" onClick={() => setRetry((r) => r + 1)} className="app-error-retry">
            Try again
          </button>
        )}
        <Link to="/people" className="person-detail-back">← Back to People</Link>
      </div>
    )
  }

  const match = getAttendeeMatchDetails(attendee, profile, sessions)
  const tags = getTags(attendee.interests, 4)

  return (
    <div className="person-detail-page">
      <Link to="/people" className="person-detail-back">← Back to People</Link>

      {/* A. Profile card */}
      <header className="person-detail-profile">
        <h1 className="person-detail-name">{attendee.full_name}</h1>
        <p className="person-detail-role">{attendee.role} · {attendee.company}</p>
        <p className="person-detail-country">{attendee.country}</p>
        <p className="person-detail-bio">{attendee.bio}</p>
        <div className="person-detail-tags">
          {tags.map((tag) => (
            <span key={tag} className="person-detail-tag">{tag}</span>
          ))}
        </div>
      </header>

      {/* B. Match summary card */}
      <section className="person-detail-card person-detail-match">
        <h2 className="person-detail-card-label">Why we matched you</h2>
        <span className="person-detail-match-pill">{match.matchLevel}</span>
        <ul className="person-detail-reasons">
          {match.reasons.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      </section>

      {/* C. Icebreaker card */}
      <section className="person-detail-card person-detail-icebreaker">
        <h2 className="person-detail-card-label">
          <span className="person-detail-icon">💬</span> Suggested conversation starter
        </h2>
        <ul className="person-detail-icebreakers">
          {match.icebreakers.map((text, i) => (
            <li key={i}>"{text}"</li>
          ))}
        </ul>
      </section>

      {/* D. Meeting time card */}
      <section className="person-detail-card person-detail-meeting">
        <h2 className="person-detail-card-label">When to connect</h2>
        <p className="person-detail-meeting-time">
          {hasPersonalizedPlan && suggestedTimeSlots[0]
            ? suggestedTimeSlots[0].timeRange
            : match.bestMeetingTime.timeRange}
        </p>
        <p className="person-detail-meeting-reason">
          {hasPersonalizedPlan && suggestedTimeSlots[0]
            ? suggestedTimeSlots[0].note
            : match.bestMeetingTime.reason}
        </p>
      </section>

      {/* E. Action buttons */}
      {meetupSuccessToast && (
        <div className="person-detail-toast" role="status">
          Meetup request sent
        </div>
      )}
      <div className="person-detail-actions">
        {meetupRequest ? (
          <div className="person-detail-meetup-status">
            <span className={`person-detail-meetup-badge person-detail-meetup-badge-${meetupRequest.status}`}>
              {meetupRequest.status === 'confirmed'
                ? '✓ Meetup confirmed'
                : meetupRequest.status === 'declined'
                  ? 'Meetup declined'
                  : 'Meetup requested'}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setMeetupModalOpen(true)}
            className="person-detail-btn person-detail-btn-meetup"
          >
            Request Meetup
          </button>
        )}
        <button
          type="button"
          onClick={handleSaveToPlan}
          className={`person-detail-btn person-detail-btn-primary ${saved ? 'person-detail-btn-saved' : ''} ${savedFeedback ? 'person-detail-btn-just-saved' : ''}`}
        >
          {savedFeedback ? '✓ Added to your plan' : saved ? '✓ In your plan' : 'Add to My Plan'}
        </button>
        <Link to="/" className="person-detail-btn person-detail-btn-secondary">
          My Day
        </Link>
        <Link to="/agenda" className="person-detail-btn person-detail-btn-secondary">
          Full agenda
        </Link>
      </div>

      <RequestMeetupModal
        isOpen={meetupModalOpen}
        onClose={() => setMeetupModalOpen(false)}
        attendee={attendee}
        suggestedTimeSlots={suggestedTimeSlots}
        hasPersonalizedPlan={hasPersonalizedPlan}
        onSuccess={handleMeetupSuccess}
      />
    </div>
  )
}

export default PersonDetailPage
