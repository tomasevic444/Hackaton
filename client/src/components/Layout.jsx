import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import AtmosphereBackground from './AtmosphereBackground'
import './Layout.css'

function Layout({ children }) {
  const location = useLocation()
  const { logout } = useAuth()

  return (
    <div className="layout">
      <AtmosphereBackground />
      <header className="top-nav">
        <h1 className="logo">
          <Link to="/">Community Day Copilot</Link>
        </h1>
        <button
          type="button"
          className="nav-logout"
          onClick={logout}
          aria-label="Log out"
        >
          Log out
        </button>
      </header>

      <main className="main-content">
        {children}
      </main>

      <nav className="bottom-nav">
        <Link
          to="/"
          className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
        >
          My Day
        </Link>
        <Link
          to="/plan"
          className={`nav-link ${location.pathname === '/plan' ? 'active' : ''}`}
        >
          My Plan
        </Link>
        <Link
          to="/agenda"
          className={`nav-link ${location.pathname === '/agenda' || location.pathname.startsWith('/session/') ? 'active' : ''}`}
        >
          Agenda
        </Link>
        <Link
          to="/people"
          className={`nav-link ${location.pathname === '/people' || location.pathname.startsWith('/person/') ? 'active' : ''}`}
        >
          People
        </Link>
      </nav>
    </div>
  )
}

export default Layout
