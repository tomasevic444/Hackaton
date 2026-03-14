import { createContext, useContext, useState, useCallback, useEffect } from 'react'

const SESSION_KEY = 'community-day-attendee-session'

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.id && parsed?.email) return parsed
    return null
  } catch {
    return null
  }
}

function saveSession(attendee) {
  try {
    if (attendee) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(attendee))
    } else {
      localStorage.removeItem(SESSION_KEY)
    }
  } catch {
    // localStorage unavailable
  }
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [attendee, setAttendee] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setAttendee(loadSession())
    setLoading(false)
  }, [])

  const login = useCallback(async (email, accessCode) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), accessCode }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw new Error(data.error || 'Login failed')
    }
    const att = data.attendee
    if (att) {
      saveSession(att)
      setAttendee(att)
      return att
    }
    throw new Error('Invalid response')
  }, [])

  const logout = useCallback(() => {
    saveSession(null)
    setAttendee(null)
  }, [])

  const value = {
    attendee,
    isAuthenticated: !!attendee,
    login,
    logout,
    loading,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
