import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ROLE_LABELS = { patient: 'Patient', doctor: 'Doctor', admin: 'Admin' }

export default function Navbar() {
  const { user, profile, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    setOpen(false)
    setMenuOpen(false)
    navigate('/login')
  }

  const links = []
  if (profile) {
    if (profile.role === 'patient') {
      links.push({ to: '/dashboard', label: 'Dashboard' })
      links.push({ to: '/doctors', label: 'Find Doctors' })
      links.push({ to: '/my-appointments', label: 'My Appointments' })
    } else if (profile.role === 'doctor') {
      links.push({ to: '/doctor', label: 'Doctor Dashboard' })
    } else if (profile.role === 'admin') {
      links.push({ to: '/admin', label: 'Admin Dashboard' })
    }
  }

  const initials = profile?.name
    ? profile.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U'

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <img src="/logo.svg" alt="MediCare logo" className="brand-logo" />
          <span className="brand-text">MediCare</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={`hamburger ${open ? 'hamburger-open' : ''}`} />
        </button>

        <nav className={`nav-links ${open ? 'nav-links-open' : ''}`}>
          {!user && (
            <>
              <NavLink to="/" className="nav-link" end onClick={() => setOpen(false)}>
                Home
              </NavLink>
              <NavLink to="/login" className="nav-link" onClick={() => setOpen(false)}>
                Log in
              </NavLink>
              <NavLink to="/register" className="nav-link nav-cta" onClick={() => setOpen(false)}>
                Sign up
              </NavLink>
            </>
          )}

          {user && (
            <>
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </NavLink>
              ))}

              <div className="user-menu">
                <button
                  type="button"
                  className="user-chip"
                  onClick={() => setMenuOpen((m) => !m)}
                >
                  <span className="avatar">{initials}</span>
                  <span className="user-chip-name">
                    {profile?.name?.split(' ')[0] || 'User'}
                    <small>{ROLE_LABELS[profile?.role]}</small>
                  </span>
                </button>
                {menuOpen && (
                  <div className="user-dropdown">
                    <div className="user-dropdown-header">
                      <strong>{profile?.name}</strong>
                      <span>{profile?.email}</span>
                    </div>
                    <button
                      type="button"
                      className="dropdown-item dropdown-item-danger"
                      onClick={handleLogout}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
