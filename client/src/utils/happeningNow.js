/**
 * Lightweight event-time logic for Happening Now / Next Up.
 * Uses current local time and session/meetup data.
 */

function parseTime(t) {
  if (!t) return null
  const str = String(t).replace('–', '-').split('-')[0].trim()
  const [h, m] = str.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

function formatMins(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function getNowMinutes() {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

/**
 * Returns status object for Happening Now card.
 * @param {Array} sessions - session list
 * @param {Array} meetups - confirmed meetups for current user [{ target_name, suggested_time, ... }]
 * @param {Object} recommendedSession - AI recommended session
 */
export function getHappeningNowStatus(sessions, meetups = [], recommendedSession = null) {
  const now = getNowMinutes()
  const sess = Array.isArray(sessions) ? sessions : []
  const sorted = [...sess].sort((a, b) => parseTime(a.start_time) - parseTime(b.start_time))

  const confirmedMeetups = (meetups || []).filter((m) => m.status === 'confirmed')
  const nextMeetup = confirmedMeetups.find((m) => {
    const [startStr] = String(m.suggested_time || '').split(/[–\-]/)
    const start = parseTime(startStr)
    return start >= now - 30
  })

  for (const s of sorted) {
    const start = parseTime(s.start_time)
    const end = parseTime(s.end_time)
    if (now >= start && now < end) {
      return {
        kind: 'now',
        label: 'Happening now',
        title: s.title,
        time: `${s.start_time} – ${s.end_time}`,
        room: s.room,
        sessionId: s.id,
      }
    }
  }

  for (const s of sorted) {
    const start = parseTime(s.start_time)
    const minsUntil = start - now
    if (minsUntil > 0 && minsUntil <= 30) {
      return {
        kind: 'soon',
        label: 'Starting soon',
        title: s.title,
        time: `${s.start_time} – ${s.end_time}`,
        room: s.room,
        minsUntil,
        sessionId: s.id,
      }
    }
  }

  if (nextMeetup) {
    const [startStr] = String(nextMeetup.suggested_time || '').split(/[–\-]/)
    const start = parseTime(startStr)
    const minsUntil = start - now
    if (minsUntil >= 0 && minsUntil <= 60) {
      return {
        kind: 'meetup',
        label: 'Your meetup',
        title: `Meetup with ${nextMeetup.target_name || 'someone'}`,
        time: nextMeetup.suggested_time,
        minsUntil,
        personId: nextMeetup.target_attendee_id,
      }
    }
  }

  const nextSession = sorted.find((s) => parseTime(s.start_time) > now)
  if (nextSession) {
    return {
      kind: 'next',
      label: 'Your next move',
      title: nextSession.title,
      time: `${nextSession.start_time} – ${nextSession.end_time}`,
      room: nextSession.room,
      sessionId: nextSession.id,
    }
  }

  const networking = sorted.find((s) => s.is_networking)
  if (networking) {
    return {
      kind: 'fallback',
      label: 'Later today',
      title: networking.title || 'Evening Networking',
      time: `${networking.start_time} – ${networking.end_time}`,
      room: networking.room,
      sessionId: networking.id,
    }
  }

  return {
    kind: 'fallback',
    label: 'Event day',
    title: recommendedSession?.title || 'Check the agenda',
    time: recommendedSession ? `${recommendedSession.start_time} – ${recommendedSession.end_time}` : '',
    room: recommendedSession?.room || '',
    sessionId: recommendedSession?.id,
  }
}
