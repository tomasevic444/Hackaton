const STORAGE_PREFIX_ATTENDEES = 'community-day-saved-attendees'
const STORAGE_PREFIX_SESSIONS = 'community-day-saved-sessions'

function storageKeyAttendees(attendeeId) {
  return attendeeId ? `${STORAGE_PREFIX_ATTENDEES}-${attendeeId}` : null
}

function storageKeySessions(attendeeId) {
  return attendeeId ? `${STORAGE_PREFIX_SESSIONS}-${attendeeId}` : null
}

export function getSavedAttendeeIds(attendeeId) {
  const key = storageKeyAttendees(attendeeId)
  if (!key) return []
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function isAttendeeSaved(id, attendeeId) {
  return getSavedAttendeeIds(attendeeId).includes(String(id))
}

export function saveAttendee(id, attendeeId) {
  const key = storageKeyAttendees(attendeeId)
  if (!key) return
  try {
    const ids = getSavedAttendeeIds(attendeeId)
    const str = String(id)
    if (ids.includes(str)) return
    ids.push(str)
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // localStorage may be unavailable (private browsing, quota)
  }
}

export function removeAttendee(id, attendeeId) {
  const key = storageKeyAttendees(attendeeId)
  if (!key) return
  try {
    const ids = getSavedAttendeeIds(attendeeId).filter((i) => i !== String(id))
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // localStorage may be unavailable
  }
}

export function toggleAttendee(id, attendeeId) {
  const saved = isAttendeeSaved(id, attendeeId)
  if (saved) removeAttendee(id, attendeeId)
  else saveAttendee(id, attendeeId)
  return !saved
}

// Sessions
export function getSavedSessionIds(attendeeId) {
  const key = storageKeySessions(attendeeId)
  if (!key) return []
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function isSessionSaved(id, attendeeId) {
  return getSavedSessionIds(attendeeId).includes(String(id))
}

export function saveSession(id, attendeeId) {
  const key = storageKeySessions(attendeeId)
  if (!key) return
  try {
    const ids = getSavedSessionIds(attendeeId)
    const str = String(id)
    if (ids.includes(str)) return
    ids.push(str)
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // localStorage unavailable
  }
}

export function removeSession(id, attendeeId) {
  const key = storageKeySessions(attendeeId)
  if (!key) return
  try {
    const ids = getSavedSessionIds(attendeeId).filter((i) => i !== String(id))
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    // localStorage unavailable
  }
}

export function toggleSession(id, attendeeId) {
  const saved = isSessionSaved(id, attendeeId)
  if (saved) removeSession(id, attendeeId)
  else saveSession(id, attendeeId)
  return !saved
}
