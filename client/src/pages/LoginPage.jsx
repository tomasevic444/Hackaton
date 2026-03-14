import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import AtmosphereBackground from '../components/AtmosphereBackground'
import './LoginPage.css'

function LoginPage() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const trimmedEmail = email.trim()
    const trimmedCode = accessCode.trim()
    if (!trimmedEmail || !trimmedCode) {
      setError('Please enter both email and access code.')
      return
    }
    setLoading(true)
    try {
      await login(trimmedEmail, trimmedCode)
    } catch (err) {
      setError(err.message || 'Invalid email or access code. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <AtmosphereBackground />
      <div className="login-card">
        <h1 className="login-title">Community Day Copilot</h1>
        <p className="login-tagline">Access your personalized Community Day experience</p>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              autoComplete="email"
              disabled={loading}
              autoFocus
            />
          </div>
          <div className="login-field">
            <label htmlFor="login-code">Private access code</label>
            <input
              id="login-code"
              type="text"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="XXXX-XXXX"
              autoComplete="off"
              disabled={loading}
            />
          </div>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? 'Accessing…' : 'Access My Day'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default LoginPage
