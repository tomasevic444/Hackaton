/**
 * Lightweight meeting-slot suggestion using event schedule.
 * Prefers: networking slots, breaks between sessions, after relevant sessions.
 * Avoids overlapping major sessions.
 */

function parseTime(t) {
  if (!t) return null
  const [h, m] = String(t).split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

function formatTime(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Suggest a meeting slot based on sessions.
 * Returns { timeRange: "15:30–15:45", note: "after Retail Tech Trends" }
 */
export function getSuggestedMeetingTime(sessions) {
  const sess = Array.isArray(sessions) ? sessions : []
  const sorted = [...sess].sort((a, b) => parseTime(a.start_time) - parseTime(b.start_time))

  const networking = sorted.find((s) => s.is_networking)
  const nonNetworking = sorted.filter((s) => !s.is_networking)

  // Option 1: 15 min before networking event
  if (networking) {
    const start = parseTime(networking.start_time)
    const slotStart = start - 15
    if (slotStart >= 0) {
      const slotEnd = slotStart + 15
      return {
        timeRange: `${formatTime(slotStart)}–${formatTime(slotEnd)}`,
        note: `before ${networking.title || 'Evening Networking Event'}`,
      }
    }
  }

  // Option 2: Break after first major session (e.g. 10:15–10:30 after Regulatory Updates)
  if (nonNetworking.length >= 1) {
    const first = nonNetworking[0]
    const end = parseTime(first.end_time)
    const slotStart = end
    const slotEnd = slotStart + 15
    const nextSession = nonNetworking.find((s) => parseTime(s.start_time) > end)
    const nextStart = nextSession ? parseTime(nextSession.start_time) : 9999
    if (slotEnd <= nextStart) {
      return {
        timeRange: `${formatTime(slotStart)}–${formatTime(slotEnd)}`,
        note: `after ${first.title || 'morning session'}`,
      }
    }
  }

  // Option 3: Break after Retail Tech Trends (14:00–15:00) → 15:00–15:15
  const retailSession = nonNetworking.find(
    (s) =>
      (s.title || '').toLowerCase().includes('retail') ||
      (s.tags || '').toLowerCase().includes('retail')
  )
  if (retailSession) {
    const end = parseTime(retailSession.end_time)
    return {
      timeRange: `${formatTime(end)}–${formatTime(end + 15)}`,
      note: `after ${retailSession.title}`,
    }
  }

  // Option 4: Default slot 15:30–15:45 (common break)
  return {
    timeRange: '15:30–15:45',
    note: 'between Expert Consultation and Evening Networking',
  }
}
