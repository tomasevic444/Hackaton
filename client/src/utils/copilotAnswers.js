/**
 * Lightweight Copilot answer generation for Ask Copilot.
 * Uses existing recommendation logic—no external LLM.
 */

import {
  getRecommendedSession,
  getSessionRecommendationReason,
  getTopAttendees,
  getAttendeeMatchReason,
  getBestNetworkingSlot,
} from './recommendations'

const PROMPTS = [
  { id: 'not-miss', label: 'What should I not miss?' },
  { id: 'meet-next', label: 'Who should I meet next?' },
  { id: 'networking', label: 'Plan my best networking moment' },
  { id: 'strategy', label: 'Give me my event strategy' },
]

function getAnswerNotMiss(profile, sessions, recommendedSession) {
  const session = recommendedSession || sessions?.[0]
  if (!session) {
    return {
      text: 'No sessions loaded yet. Check back once the agenda is available.',
      cta: null,
    }
  }
  const reason = getSessionRecommendationReason(session, profile)
  return {
    text: `Don't miss "${session.title}" (${session.start_time} – ${session.end_time}). ${reason}`,
    cta: { label: 'Open full agenda', to: '/agenda' },
    sessionId: session.id,
  }
}

function getAnswerMeetNext(profile, attendees, topPeople) {
  const person = topPeople?.[0] || attendees?.[0]
  if (!person) {
    return {
      text: 'No attendees loaded yet. Check back once the attendee list is available.',
      cta: null,
    }
  }
  const reason = getAttendeeMatchReason(person, profile)
  return {
    text: `Meet ${person.full_name} (${person.role} at ${person.company}). ${reason}`,
    cta: { label: 'See this match', to: `/person/${person.id}` },
    personId: person.id,
  }
}

function getAnswerNetworking(profile, sessions, networkingSlot) {
  const slot = networkingSlot || getBestNetworkingSlot(sessions || [])
  if (!slot) {
    return {
      text: 'The best networking moment is typically after the main sessions—look for the evening networking slot.',
      cta: { label: 'Open agenda', to: '/agenda' },
    }
  }
  return {
    text: `Your best networking moment: ${slot.startTime} – ${slot.endTime} (${slot.title}). Ideal window—after the main sessions, before the day winds down.`,
    cta: { label: 'Open agenda', to: '/agenda' },
  }
}

function getAnswerStrategy(profile, recommendedSession, topPeople, networkingSlot, savedCount) {
  const parts = []
  if (profile?.goal) {
    parts.push(`Your goal: ${profile.goal}.`)
  }
  if (recommendedSession) {
    parts.push(`Start with "${recommendedSession.title}"—it fits your interests.`)
  }
  if (topPeople?.length) {
    parts.push(`Then connect with ${topPeople[0].full_name} and similar matches.`)
  }
  if (networkingSlot) {
    parts.push(`Save ${networkingSlot.startTime}–${networkingSlot.endTime} for networking.`)
  }
  if (savedCount > 0) {
    parts.push(`You've saved ${savedCount} item${savedCount !== 1 ? 's' : ''} to your plan—review them before the event.`)
  }
  const text = parts.length
    ? parts.join(' ')
    : 'Set your preferences to get a personalized strategy. Use Customize to pick your role and interests.'
  return {
    text,
    cta: parts.length ? { label: 'Open full agenda', to: '/agenda' } : null,
  }
}

export function getCopilotPrompts() {
  return PROMPTS
}

export function getCopilotAnswer(promptId, context) {
  const {
    profile,
    sessions = [],
    attendees = [],
    recommendedSession,
    topPeople,
    networkingSlot,
    savedCount = 0,
  } = context

  switch (promptId) {
    case 'not-miss':
      return getAnswerNotMiss(profile, sessions, recommendedSession)
    case 'meet-next':
      return getAnswerMeetNext(profile, attendees, topPeople)
    case 'networking':
      return getAnswerNetworking(profile, sessions, networkingSlot)
    case 'strategy':
      return getAnswerStrategy(profile, recommendedSession, topPeople, networkingSlot, savedCount)
    default:
      return { text: 'Ask something specific to get a personalized answer.', cta: null }
  }
}
