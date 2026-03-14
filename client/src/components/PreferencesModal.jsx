import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { usePreferences } from '../context/PreferencesContext'
import './PreferencesModal.css'

function normalizeInterest(val) {
  return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

function toInterestsArray(val) {
  if (Array.isArray(val)) return val
  if (typeof val === 'string') return val.split(/,\s*/).map((s) => s.trim()).filter(Boolean)
  return []
}

function toCanonicalInterests(raw, optionStrings) {
  const seen = new Set()
  const result = []
  const rawArr = toInterestsArray(raw)
  for (const opt of optionStrings) {
    const optNorm = normalizeInterest(opt)
    const matches = rawArr.some((r) => {
      const rNorm = normalizeInterest(r)
      if (!rNorm) return false
      return optNorm === rNorm || (rNorm.length >= 2 && optNorm.includes(rNorm))
    })
    if (matches && !seen.has(optNorm)) {
      seen.add(optNorm)
      result.push(opt)
    }
  }
  return result
}

function PreferencesModal({ isOpen, onClose }) {
  const { preferences, updatePreferences, reset, options, isDefault } = usePreferences()
  const initialInterests = toCanonicalInterests(preferences.interests, options.INTERESTS)
  const [role, setRole] = useState(preferences.role)
  const [selectedInterests, setSelectedInterests] = useState([...initialInterests])
  const [goal, setGoal] = useState(preferences.goal)
  const didOpen = useRef(false)

  useEffect(() => {
    if (isOpen) {
      if (!didOpen.current) {
        didOpen.current = true
        setRole(preferences.role)
        setSelectedInterests([...toCanonicalInterests(preferences.interests, options.INTERESTS)])
        setGoal(preferences.goal)
      }
    } else {
      didOpen.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only sync when modal opens, not when preferences change
  }, [isOpen])

  const toggleInterest = (interest) => {
    setSelectedInterests((prev) => {
      const isCurrentlySelected = prev.some((s) => normalizeInterest(s) === normalizeInterest(interest))
      if (isCurrentlySelected) {
        const next = prev.filter((s) => normalizeInterest(s) !== normalizeInterest(interest))
        if (process.env.NODE_ENV === 'development') console.log('[Preferences] deselect:', interest, '->', next)
        return next
      }
      if (prev.length < 3) {
        const next = [...prev, interest]
        if (process.env.NODE_ENV === 'development') console.log('[Preferences] select:', interest, '->', next)
        return next
      }
      if (process.env.NODE_ENV === 'development') console.log('[Preferences] ignore (max 3):', interest)
      return prev
    })
  }

  const handleApply = () => {
    updatePreferences({
      role,
      interests: selectedInterests.length > 0 ? selectedInterests : options.INTERESTS.slice(0, 2),
      goal,
    })
    onClose()
  }

  const handleReset = () => {
    reset()
    onClose()
  }

  if (!isOpen) return null

  const modalContent = (
    <div className="preferences-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="preferences-sheet" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
        <div className="preferences-header">
          <h2 className="preferences-title">Your preferences</h2>
          <p className="preferences-subtitle">Customize your recommendations</p>
          <button type="button" className="preferences-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="preferences-body">
          <div className="preferences-field">
            <label className="preferences-label">Role</label>
            <div className="preferences-pills">
              {options.ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`preferences-pill ${role === r ? 'preferences-pill-active' : ''}`}
                  onClick={() => setRole(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="preferences-field">
            <label className="preferences-label">Interests (pick 2–3)</label>
            <div className="preferences-pills preferences-pills-wrap">
              {options.INTERESTS.map((interest) => {
                const isSelected = selectedInterests.some((s) => normalizeInterest(s) === normalizeInterest(interest))
                const isDisabled = !isSelected && selectedInterests.length >= 3
                if (process.env.NODE_ENV === 'development') {
                  console.log('[Preferences chip]', {
                    interest,
                    isSelected,
                    isDisabled,
                    selectedInterests: [...selectedInterests],
                    normalized: selectedInterests.map(normalizeInterest),
                  })
                }
                return (
                  <button
                    key={interest}
                    type="button"
                    className={`preferences-pill preferences-pill-chip ${isSelected ? 'preferences-pill-active' : ''} ${isDisabled ? 'preferences-pill-chip-disabled' : ''}`}
                    disabled={isDisabled}
                    onClick={() => toggleInterest(interest)}
                  >
                    {interest}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="preferences-field">
            <label className="preferences-label">Main goal</label>
            <div className="preferences-pills preferences-pills-stack">
              {options.GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={`preferences-pill preferences-pill-goal ${goal === g ? 'preferences-pill-active' : ''}`}
                  onClick={() => setGoal(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="preferences-actions">
          <button type="button" className="preferences-btn preferences-btn-primary" onClick={handleApply}>
            Update recommendations
          </button>
          {!isDefault && (
            <button type="button" className="preferences-btn preferences-btn-reset" onClick={handleReset}>
              Reset to Alex
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}

export default PreferencesModal
