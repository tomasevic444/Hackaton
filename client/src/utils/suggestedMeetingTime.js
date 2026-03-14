/**
 * Personalized meeting-slot suggestions using attendee's plan and event schedule.
 * Avoids conflicts with saved sessions and confirmed meetups.
 */

function parseTime(t) {
  if (!t) return null
  const [h, m] = String(t).trim().split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

function formatTime(minutes) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function parseTimeRange(str) {
  if (!str || typeof str !== 'string') return null
  const parts = str.split(/[–\-]/).map((s) => s.trim())
  if (parts.length < 2) return null
  const start = parseTime(parts[0])
  const end = parseTime(parts[1])
  if (start == null || end == null) return null
  return { start, end }
}

function overlaps(slotStart, slotEnd, blockStart, blockEnd) {
  return slotStart < blockEnd && slotEnd > blockStart
}

/**
 * Build occupied time blocks from saved sessions and confirmed meetups.
 */
function getOccupiedBlocks(sessions, savedSessionIds, confirmedMeetups) {
  const blocks = []
  const sess = Array.isArray(sessions) ? sessions : []
  const savedIds = new Set((savedSessionIds || []).map(String))

  for (const s of sess) {
    if (!savedIds.has(String(s.id))) continue
    const start = parseTime(s.start_time)
    const end = parseTime(s.end_time)
    if (start != null && end != null) blocks.push({ start, end, title: s.title })
  }

  for (const m of confirmedMeetups || []) {
    const range = parseTimeRange(m.suggested_time)
    if (range) blocks.push({ start: range.start, end: range.end, title: 'Meetup' })
  }

  return blocks
}

/**
 * Check if a 15-min slot conflicts with any occupied block.
 */
function hasConflict(slotStart, slotEnd, occupiedBlocks) {
  return occupiedBlocks.some((b) => overlaps(slotStart, slotEnd, b.start, b.end))
}

/**
 * Get personalized meeting slots for the current attendee.
 * @param {Object} opts
 * @param {Array} opts.sessions - Full event schedule
 * @param {Array} opts.savedSessionIds - Session IDs saved by current user
 * @param {Array} opts.confirmedMeetups - Confirmed meetups for current user [{ suggested_time }]
 * @param {string} opts.attendeeId - Current attendee ID (for savedPlan)
 * @returns {{ slots: Array<{timeRange, note}>, hasPersonalizedPlan: boolean }}
 */
export function getPersonalizedMeetingSlots(opts) {
  const { sessions = [], savedSessionIds = [], confirmedMeetups = [] } = opts || {}
  const sess = Array.isArray(sessions) ? sessions : []
  const sorted = [...sess].sort((a, b) => parseTime(a.start_time) - parseTime(b.start_time))
  const occupiedBlocks = getOccupiedBlocks(sess, savedSessionIds, confirmedMeetups)
  const hasPersonalizedPlan = savedSessionIds.length > 0 || confirmedMeetups.length > 0

  const slots = []
  const seen = new Set()
  const SLOT_DUR = 15

  const addSlot = (startMins, note) => {
    const endMins = startMins + SLOT_DUR
    if (hasConflict(startMins, endMins, occupiedBlocks)) return
    const key = `${startMins}`
    if (seen.has(key)) return
    seen.add(key)
    slots.push({
      timeRange: `${formatTime(startMins)}–${formatTime(endMins)}`,
      note,
    })
  }

  const networking = sorted.find((s) => s.is_networking)
  const nonNetworking = sorted.filter((s) => !s.is_networking)

  // Slot 1: 15 min before networking
  if (networking) {
    const start = parseTime(networking.start_time)
    const slotStart = start - SLOT_DUR
    if (slotStart >= 0) {
      addSlot(
        slotStart,
        hasPersonalizedPlan
          ? `before ${networking.title || 'Evening Networking'}—open gap in your day`
          : `before ${networking.title || 'Evening Networking Event'}`
      )
    }
  }

  // Slot 2: After first morning session (or first saved session if any)
  if (nonNetworking.length >= 1) {
    const first = nonNetworking[0]
    const end = parseTime(first.end_time)
    const nextSession = nonNetworking.find((s) => parseTime(s.start_time) > end)
    const nextStart = nextSession ? parseTime(nextSession.start_time) : 9999
    if (end + SLOT_DUR <= nextStart) {
      const isSaved = savedSessionIds.includes(String(first.id))
      addSlot(
        end,
        hasPersonalizedPlan && isSaved
          ? `after your saved "${first.title || 'morning session'}"`
          : `after ${first.title || 'morning session'}`
      )
    }
  }

  // Slot 3: After second session or mid-morning break
  if (nonNetworking.length >= 2) {
    const second = nonNetworking[1]
    const end = parseTime(second.end_time)
    const nextSession = nonNetworking.find((s) => parseTime(s.start_time) > end)
    const nextStart = nextSession ? parseTime(nextSession.start_time) : 9999
    if (end + SLOT_DUR <= nextStart) {
      const isSaved = savedSessionIds.includes(String(second.id))
      addSlot(
        end,
        hasPersonalizedPlan && isSaved
          ? `after your saved "${second.title}"`
          : `after ${second.title}`
      )
    }
  }

  // Slot 4: After Retail Tech or mid-afternoon
  const retailSession = nonNetworking.find(
    (s) =>
      (s.title || '').toLowerCase().includes('retail') ||
      (s.tags || '').toLowerCase().includes('retail')
  )
  if (retailSession) {
    const end = parseTime(retailSession.end_time)
    const isSaved = savedSessionIds.includes(String(retailSession.id))
    addSlot(
      end,
      hasPersonalizedPlan && isSaved
        ? `after your saved "${retailSession.title}"`
        : `after ${retailSession.title}`
    )
  } else {
    addSlot(parseTime('15:30') || 930, 'between Expert Consultation and Evening Networking')
  }

  if (slots.length < 2) {
    const fallback = getGenericFallbackSlots(sess)
    for (const f of fallback) {
      const [startStr] = f.timeRange.split(/[–\-]/)
      const start = parseTime(startStr?.trim())
      if (start != null && !hasConflict(start, start + SLOT_DUR, occupiedBlocks)) {
        const key = `${start}`
        if (!seen.has(key)) {
          seen.add(key)
          slots.push(f)
        }
      }
    }
  }

  return {
    slots: slots.slice(0, 3),
    hasPersonalizedPlan,
  }
}

/**
 * Returns 2–3 suggested meeting slots (legacy API).
 * Prefer getPersonalizedMeetingSlots when attendee plan data is available.
 */
export function getSuggestedMeetingTimeSlots(sessions) {
  const { slots } = getPersonalizedMeetingSlots({
    sessions,
    savedSessionIds: [],
    confirmedMeetups: [],
  })
  if (slots.length > 0) return slots
  return getGenericFallbackSlots(sessions)
}

function getGenericFallbackSlots(sessions) {
  const sess = Array.isArray(sessions) ? sessions : []
  const sorted = [...sess].sort((a, b) => parseTime(a.start_time) - parseTime(b.start_time))
  const slots = []
  const networking = sorted.find((s) => s.is_networking)
  const nonNetworking = sorted.filter((s) => !s.is_networking)

  if (networking) {
    const start = parseTime(networking.start_time)
    if (start >= 15) {
      slots.push({
        timeRange: `${formatTime(start - 15)}–${formatTime(start)}`,
        note: `before ${networking.title || 'Evening Networking Event'}`,
      })
    }
  }
  if (nonNetworking.length >= 1) {
    const first = nonNetworking[0]
    const end = parseTime(first.end_time)
    slots.push({
      timeRange: `${formatTime(end)}–${formatTime(end + 15)}`,
      note: `after ${first.title || 'morning session'}`,
    })
  }
  if (slots.length < 2) {
    slots.push({
      timeRange: '15:30–15:45',
      note: 'between Expert Consultation and Evening Networking',
    })
  }
  return slots.slice(0, 3)
}

/** @deprecated Use getPersonalizedMeetingSlots or getSuggestedMeetingTimeSlots. */
export function getSuggestedMeetingTime(sessions) {
  const slots = getSuggestedMeetingTimeSlots(sessions)
  return slots[0] || { timeRange: '17:45–18:00', note: 'before Evening Networking Event' }
}
