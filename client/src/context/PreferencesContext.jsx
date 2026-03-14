import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import {
  getPreferences,
  savePreferences,
  resetToDefault,
  ROLES,
  INTERESTS,
  GOALS,
  DEFAULT_PREFERENCES,
  preferencesToProfile,
} from '../utils/preferences'
import { useAuth } from './AuthContext'

const PreferencesContext = createContext(null)

export function PreferencesProvider({ children }) {
  const { attendee } = useAuth()
  const [preferences, setPreferencesState] = useState(() =>
    getPreferences(attendee?.id, attendee)
  )

  useEffect(() => {
    setPreferencesState(getPreferences(attendee?.id, attendee))
  }, [attendee])

  const updatePreferences = useCallback((updates) => {
    setPreferencesState((prev) => {
      const next = { ...prev, ...updates }
      savePreferences(next, attendee?.id)
      return next
    })
  }, [attendee?.id])

  const reset = useCallback(() => {
    const next = resetToDefault(attendee?.id, attendee)
    setPreferencesState(next)
    return next
  }, [attendee])

  const value = {
    preferences,
    profile: preferencesToProfile(preferences),
    updatePreferences,
    reset,
    options: { ROLES, INTERESTS, GOALS },
    isDefault: preferences.role === DEFAULT_PREFERENCES.role &&
      JSON.stringify(preferences.interests) === JSON.stringify(DEFAULT_PREFERENCES.interests) &&
      preferences.goal === DEFAULT_PREFERENCES.goal,
  }

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider')
  return ctx
}
