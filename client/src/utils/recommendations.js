/**
 * Lightweight recommendation logic for Community Day Copilot.
 * Matches user interests to sessions and attendees.
 */

function normalizeKeywords(str) {
  if (!str) return []
  return str
    .toLowerCase()
    .split(/[,\s]+/)
    .filter(Boolean)
}

function scoreOverlap(userKeywords, targetKeywords) {
  const user = new Set(normalizeKeywords(userKeywords))
  const target = normalizeKeywords(targetKeywords)
  let score = 0
  for (const t of target) {
    if (user.has(t)) score += 2
    else if ([...user].some((u) => t.includes(u) || u.includes(t))) score += 1
  }
  return score
}

/**
 * Get the best session match for the user.
 * Prioritizes: interest overlap, then non-networking sessions, then by start time.
 */
export function getRecommendedSession(sessions, userProfile) {
  if (!sessions?.length) return null
  if (!userProfile) return sessions.find((s) => !s.is_networking) || sessions[0]

  const interests = userProfile.interests || ''
  const scored = sessions
    .filter((s) => !s.is_networking)
    .map((s) => ({
      session: s,
      score: scoreOverlap(interests, s.tags) + (s.title ? scoreOverlap(interests, s.title) : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)

  return scored[0]?.session ?? sessions[0]
}

/**
 * Get personalized explanation for why a session is recommended.
 */
export function getSessionRecommendationReason(session, userProfile) {
  const interests = normalizeKeywords(userProfile?.interests || '')
  const tags = normalizeKeywords(session?.tags || '')
  const matches = interests.filter((i) => tags.some((t) => t.includes(i) || i.includes(t)))

  if (matches.includes('pos') || matches.some((m) => m.includes('integration')))
    return 'Fits your focus on POS integrations.'
  if (matches.includes('regulation') || matches.some((m) => m.includes('regulat')))
    return 'Covers the regulation changes you care about.'
  if (matches.includes('networking'))
    return 'Strong opportunity to connect with peers.'
  if (matches.length) return `Aligns with your interests in ${matches.join(', ')}.`
  return 'Worth your time for your role and goals.'
}

/**
 * Get top attendee matches for the user.
 */
export function getTopAttendees(attendees, userProfile, limit = 3) {
  if (!attendees?.length || !userProfile) return []

  const interests = userProfile.interests || ''
  const goal = (userProfile.goal || '').toLowerCase()
  const boostForPeople = goal.includes('people') ? 1 : 0

  const scored = attendees.map((a) => ({
    attendee: a,
    score:
      scoreOverlap(interests, a.interests) +
      scoreOverlap(interests, a.role) +
      (a.role?.toLowerCase().includes('partner') ? 1 : 0) +
      (a.role?.toLowerCase().includes('business development') ? boostForPeople : 0),
  }))

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.attendee)
}

/**
 * Get one-line reason why an attendee is relevant.
 */
export function getAttendeeMatchReason(attendee, userProfile) {
  const interests = normalizeKeywords(userProfile?.interests || '')
  const attInterests = normalizeKeywords(attendee?.interests || '')
  const overlap = interests.filter((i) => attInterests.some((a) => a.includes(i) || i.includes(a)))

  if (overlap.includes('pos') || overlap.some((o) => o.includes('integration')))
    return 'Strong overlap on POS and integration—worth a conversation.'
  if (overlap.includes('regulation') || overlap.some((o) => o.includes('regulat')))
    return 'Shared focus on compliance and regulation.'
  if (overlap.includes('networking') || attendee?.role?.toLowerCase().includes('partner'))
    return 'Great for expanding your network.'
  if (overlap.length) return `Shared interests: ${overlap.join(', ')}.`
  return 'Relevant to your goals.'
}

/**
 * Compute attendee match score (0–10).
 */
function getAttendeeMatchScore(attendee, userProfile) {
  if (!attendee || !userProfile) return 0
  const interests = userProfile.interests || ''
  const role = attendee.role || ''
  let score = scoreOverlap(interests, attendee.interests) + scoreOverlap(interests, role)
  if (role.toLowerCase().includes('partner') || role.toLowerCase().includes('integration')) score += 2
  if (role.toLowerCase().includes('pos') || role.toLowerCase().includes('compliance')) score += 2
  return Math.min(10, score)
}

/**
 * Get match level label.
 */
function getMatchLevel(score) {
  if (score >= 10) return 'Top match'
  if (score >= 6) return 'Strong match'
  if (score >= 3) return 'Good match'
  return 'Worth meeting'
}

/**
 * Get match reasons for the attendee (2–3 bullet points).
 */
function getAttendeeMatchReasons(attendee, userProfile) {
  if (!attendee || !userProfile) return []
  const reasons = []
  const user = normalizeKeywords(userProfile.interests || '')
  const att = normalizeKeywords(attendee.interests || '')
  const role = (attendee.role || '').toLowerCase()

  const hasPos = user.some((u) => u.includes('pos') || u.includes('integration')) &&
    (att.some((a) => a.includes('pos') || a.includes('integration')) || role.includes('pos') || role.includes('integration'))
  const hasRegulation = user.some((u) => u.includes('regulat')) &&
    (att.some((a) => a.includes('regulat') || a.includes('compliance')) || role.includes('compliance'))
  const hasNetworking = user.some((u) => u.includes('network')) ||
    role.includes('partner') || role.includes('business development')

  if (hasPos) reasons.push('Shared interest in POS integrations—great for product and technical alignment.')
  if (hasRegulation) reasons.push('Can help you understand regulation changes and compliance across regions.')
  if (hasNetworking) reasons.push('Relevant for your goal of finding valuable people to meet.')
  if (reasons.length === 0 && userProfile.goal)
    reasons.push('Relevant to your goal of finding the right talks and people.')

  const region = attendee.country || ''
  if (region && user.length > 0 && reasons.length < 3)
    reasons.push(`Fresh perspective from ${region}—different market insights.`)

  return reasons.slice(0, 3)
}

/**
 * Get icebreaker suggestions (1–2).
 */
function getAttendeeIcebreakers(attendee, userProfile) {
  if (!attendee || !userProfile) return []
  const icebreakers = []
  const user = normalizeKeywords(userProfile.interests || '')
  const att = normalizeKeywords(attendee.interests || '')
  const role = (attendee.role || '').toLowerCase()

  if (user.some((u) => u.includes('pos') || u.includes('integration')) &&
    (att.some((a) => a.includes('pos') || a.includes('integration')) || role.includes('integration')))
    icebreakers.push('Ask how their team handles POS integrations across different markets.')

  if (user.some((u) => u.includes('regulat')) &&
    (att.some((a) => a.includes('regulat') || a.includes('compliance')) || role.includes('compliance')))
    icebreakers.push('Start with how regulation changes are affecting their product roadmap.')

  if (role.includes('partner') || role.includes('business development'))
    icebreakers.push('Ask about their experience building partnerships in the retail space.')

  if (icebreakers.length === 0)
    icebreakers.push("Ask what they're working on and what excites them most.")

  return icebreakers.slice(0, 2)
}

/**
 * Get best meeting time suggestion.
 */
function getAttendeeBestMeetingTime(attendee, userProfile, sessions) {
  const sess = Array.isArray(sessions) ? sessions : []
  const networking = sess.find((s) => s.is_networking)
  const regSession = sess.find((s) =>
    (s.tags || '').toLowerCase().includes('regulation') || (s.title || '').toLowerCase().includes('regulation'))
  const posSession = sess.find((s) =>
    (s.tags || '').toLowerCase().includes('pos') || (s.tags || '').toLowerCase().includes('integration'))

  const user = normalizeKeywords(userProfile?.interests || '')
  const att = normalizeKeywords(attendee?.interests || '')
  const hasPos = user.some((u) => u.includes('pos') || u.includes('integration')) &&
    att.some((a) => a.includes('pos') || a.includes('integration'))
  const hasReg = user.some((u) => u.includes('regulat')) &&
    att.some((a) => a.includes('regulat') || a.includes('compliance'))

  if (networking) {
    return {
      timeRange: `${networking.start_time} – ${networking.end_time}`,
      title: networking.title,
      reason: 'Both of you will likely attend—natural conversation starter.',
    }
  }

  if (hasPos && posSession) {
    return {
      timeRange: `${posSession.end_time} – 12:30`,
      title: 'After session',
      reason: `Right after "${posSession.title}"—you'll both have POS on your mind.`,
    }
  }

  if (hasReg && regSession) {
    return {
      timeRange: `${regSession.end_time} – 12:30`,
      title: 'After session',
      reason: `Right after "${regSession.title}"—ideal for discussing regulation changes.`,
    }
  }

  return {
    timeRange: '15:15 – 16:15',
    title: 'Expert Consultation',
    reason: 'You can both attend and connect afterward.',
  }
}

/**
 * Full attendee match details for Person Detail page.
 */
export function getAttendeeMatchDetails(attendee, userProfile, sessions = []) {
  if (!attendee) {
    return {
      matchLevel: 'Worth meeting',
      reasons: ['Relevant to your goals.'],
      icebreakers: ["Ask what they're working on and what excites them most."],
      bestMeetingTime: { timeRange: '18:00 – 20:00', title: 'Networking', reason: 'During the networking event—ideal time to connect.' },
    }
  }
  const profile = userProfile || { interests: '', goal: '' }
  const score = getAttendeeMatchScore(attendee, profile)
  return {
    matchLevel: getMatchLevel(score),
    reasons: getAttendeeMatchReasons(attendee, profile).length > 0
      ? getAttendeeMatchReasons(attendee, profile)
      : ['Relevant to your goal of finding the right talks and people.'],
    icebreakers: getAttendeeIcebreakers(attendee, profile),
    bestMeetingTime: getAttendeeBestMeetingTime(attendee, profile, sessions),
  }
}

/**
 * Get best networking slot from sessions.
 */
export function getBestNetworkingSlot(sessions) {
  const slot = sessions?.find((s) => s.is_networking)
  if (slot) {
    return {
      title: slot.title || 'Evening Networking',
      startTime: slot.start_time || '18:00',
      endTime: slot.end_time || '20:00',
      room: slot.room || 'Lobby',
    }
  }
  return { title: 'Evening Networking', startTime: '18:00', endTime: '20:00', room: 'Lobby' }
}

/**
 * Get tags as array (max n).
 */
export function getTags(str, max = 3) {
  if (!str) return []
  return str
    .split(/[,\s]+/)
    .filter(Boolean)
    .slice(0, max)
}

/**
 * Get relevance badge and short reason for a session (for Agenda).
 * Returns { badge: string | null, reason: string | null }
 */
export function getSessionRelevance(session, userProfile, recommendedSessionId) {
  if (!session || !userProfile) return { badge: null, reason: null }

  const interests = normalizeKeywords(userProfile?.interests || '')
  const tags = normalizeKeywords(session?.tags || '')
  const title = normalizeKeywords(session?.title || '')
  const score = scoreOverlap(userProfile.interests, session.tags) + scoreOverlap(userProfile.interests, session.title)

  const isNetworking = !!session?.is_networking
  const isRecommended = recommendedSessionId && session.id === recommendedSessionId

  if (isNetworking) {
    return {
      badge: 'Networking',
      reason: 'Ideal time to connect with peers and speakers.',
    }
  }

  if (isRecommended) {
    return {
      badge: 'Top pick',
      reason: getSessionRecommendationReason(session, userProfile),
    }
  }

  if (score >= 3) {
    return {
      badge: 'High relevance',
      reason: getSessionRecommendationReason(session, userProfile),
    }
  }

  if (score >= 1) {
    return {
      badge: 'Relevant',
      reason: 'Fits your goal of finding the right talks and people.',
    }
  }

  return { badge: null, reason: null }
}

/**
 * Truncate description for card preview.
 */
export function truncateDescription(str, maxLen = 100) {
  if (!str) return ''
  if (str.length <= maxLen) return str
  return str.slice(0, maxLen).trim() + '…'
}
