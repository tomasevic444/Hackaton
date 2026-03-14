const STORAGE_PREFIX = 'community-day-preferences'

function storageKey(attendeeId) {
  return attendeeId ? `${STORAGE_PREFIX}-${attendeeId}` : `${STORAGE_PREFIX}-default`
}

export const ROLES = [
  'Product Manager',
  'Compliance Lead',
  'Solutions Consultant',
  'Partner Manager',
]

export const INTERESTS = [
  'POS integrations',
  'Regulation changes',
  'Networking',
  'Retail tech',
  'Multi-country compliance',
]

export const GOALS = [
  'Find the most relevant talks',
  'Meet the right people',
  'Plan my day efficiently',
]

export const DEFAULT_PREFERENCES = {
  name: 'Alex',
  role: 'Product Manager',
  interests: ['POS integrations', 'Regulation changes', 'Networking'],
  goal: 'Find the most relevant talks',
}

function interestsToProfileString(interests) {
  return Array.isArray(interests) ? interests.join(', ') : String(interests || '')
}

export function preferencesToProfile(prefs) {
  return {
    name: prefs?.name || DEFAULT_PREFERENCES.name,
    role: prefs?.role || DEFAULT_PREFERENCES.role,
    interests: interestsToProfileString(prefs?.interests || DEFAULT_PREFERENCES.interests),
    goal: prefs?.goal || DEFAULT_PREFERENCES.goal,
  }
}

export function getPreferences(attendeeId, attendeeProfile) {
  const key = storageKey(attendeeId)
  try {
    const raw = localStorage.getItem(key)
    const base = attendeeProfile ? {
      name: attendeeProfile.full_name || attendeeProfile.name,
      role: attendeeProfile.role,
      interests: typeof attendeeProfile.interests === 'string'
        ? attendeeProfile.interests.split(/[,\s]+/).filter(Boolean)
        : (attendeeProfile.interests || DEFAULT_PREFERENCES.interests),
      goal: DEFAULT_PREFERENCES.goal,
    } : { ...DEFAULT_PREFERENCES }
    if (!raw) return { ...DEFAULT_PREFERENCES, ...base }
    const parsed = JSON.parse(raw)
    return {
      name: parsed.name ?? base.name ?? DEFAULT_PREFERENCES.name,
      role: parsed.role ?? base.role ?? DEFAULT_PREFERENCES.role,
      interests: Array.isArray(parsed.interests) ? parsed.interests : (base.interests ?? DEFAULT_PREFERENCES.interests),
      goal: parsed.goal ?? base.goal ?? DEFAULT_PREFERENCES.goal,
    }
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function savePreferences(prefs, attendeeId) {
  const key = storageKey(attendeeId)
  try {
    localStorage.setItem(key, JSON.stringify(prefs))
  } catch {
    // localStorage unavailable
  }
}

export function resetToDefault(attendeeId, attendeeProfile) {
  const base = attendeeProfile ? {
    name: attendeeProfile.full_name || attendeeProfile.name,
    role: attendeeProfile.role,
    interests: typeof attendeeProfile.interests === 'string'
      ? attendeeProfile.interests.split(/[,\s]+/).filter(Boolean)
      : DEFAULT_PREFERENCES.interests,
    goal: DEFAULT_PREFERENCES.goal,
  } : { ...DEFAULT_PREFERENCES }
  savePreferences(base, attendeeId)
  return { ...base }
}
