import { useLocation } from 'react-router-dom'
import './AtmosphereBackground.css'

/**
 * AI Mission Control atmospheric background system.
 * Renders layered visuals: gradient base, glow orbs, orbital/radar SVG, grid, vignette.
 * Intensity: strong (Home, Person Detail), light (Agenda, My Plan, People).
 */
function AtmosphereBackground() {
  const { pathname } = useLocation()

  const isStrong = pathname === '/' || pathname.startsWith('/person/')
  const intensity = isStrong ? 'strong' : 'light'

  return (
    <div
      className={`atmosphere atmosphere-${intensity}`}
      aria-hidden="true"
    >
      {/* Layer 1: Deep gradient base */}
      <div className="atmosphere-base" />

      {/* Layer 2: Blurred radial glow orbs */}
      <div className="atmosphere-orbs">
        <div className="atmosphere-orb atmosphere-orb-1" />
        <div className="atmosphere-orb atmosphere-orb-2" />
        <div className="atmosphere-orb atmosphere-orb-3" />
      </div>

      {/* Layer 3: Orbital / radar / signal SVG */}
      <div className="atmosphere-svg-layer">
        <svg
          className="atmosphere-svg"
          viewBox="0 0 400 800"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="atm-line-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(99, 102, 241, 0)" />
              <stop offset="50%" stopColor="rgba(99, 102, 241, 0.15)" />
              <stop offset="100%" stopColor="rgba(99, 102, 241, 0)" />
            </linearGradient>
            <linearGradient id="atm-line-cyan" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(34, 211, 238, 0)" />
              <stop offset="50%" stopColor="rgba(34, 211, 238, 0.12)" />
              <stop offset="100%" stopColor="rgba(34, 211, 238, 0)" />
            </linearGradient>
            <linearGradient id="atm-line-magenta" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(217, 70, 239, 0)" />
              <stop offset="50%" stopColor="rgba(217, 70, 239, 0.1)" />
              <stop offset="100%" stopColor="rgba(217, 70, 239, 0)" />
            </linearGradient>
          </defs>
          {/* Orbital arcs - radar-style */}
          <ellipse cx="200" cy="200" rx="180" ry="120" fill="none" stroke="url(#atm-line-grad)" strokeWidth="0.5" opacity="0.6" />
          <ellipse cx="200" cy="200" rx="140" ry="90" fill="none" stroke="url(#atm-line-grad)" strokeWidth="0.4" opacity="0.5" />
          <ellipse cx="200" cy="200" rx="100" ry="65" fill="none" stroke="url(#atm-line-grad)" strokeWidth="0.35" opacity="0.4" />
          {/* Signal path lines */}
          <line x1="200" y1="0" x2="200" y2="200" stroke="url(#atm-line-cyan)" strokeWidth="0.4" opacity="0.5" />
          <line x1="50" y1="150" x2="350" y2="150" stroke="url(#atm-line-magenta)" strokeWidth="0.35" opacity="0.4" />
          <path d="M 80 0 Q 200 100 320 0" fill="none" stroke="rgba(99, 102, 241, 0.08)" strokeWidth="0.5" />
          <path d="M 0 250 Q 150 350 400 250" fill="none" stroke="rgba(34, 211, 238, 0.06)" strokeWidth="0.4" />
        </svg>
      </div>

      {/* Layer 4: Subtle grid overlay */}
      <div className="atmosphere-grid" />

      {/* Layer 5: Particles (light dots) */}
      <div className="atmosphere-particles">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="atmosphere-particle" style={{ '--i': i }} />
        ))}
      </div>

      {/* Layer 6: Vignette / depth */}
      <div className="atmosphere-vignette" />
    </div>
  )
}

export default AtmosphereBackground
