import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ArrowUpRight, Braces, Menu, Moon, Sun, X } from 'lucide-react'
import { useAuthStore } from '@/store/auth.store'
import { useThemeStore } from '@/store/theme.store'

export default function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, user, logout } = useAuthStore()
  const { isDark, toggle } = useThemeStore()
  const [openAt, setOpenAt] = useState<string | null>(null)
  const mobileOpen = openAt === pathname

  const links = [
    { to: '/analyze', label: 'Resume review' },
    { to: '/company', label: 'Company fit' },
    ...(isAuthenticated ? [{ to: '/dashboard', label: 'My drafts' }, { to: '/compare', label: 'Compare' }] : []),
  ]

  const accountLinks = isAuthenticated ? (
    <button className="nav-link" title={user?.name} onClick={() => { logout(); setOpenAt(null); navigate('/') }}>
      Sign out
    </button>
  ) : (
    <>
      <NavLink className="nav-link" to="/login" onClick={() => setOpenAt(null)}>Log in</NavLink>
      <Link className="ink-button ink-button-small" to="/signup" onClick={() => setOpenAt(null)}>Sign up <ArrowUpRight size={15} /></Link>
    </>
  )

  return (
    <header className="site-header">
      <div className="site-width site-nav">
        <Link className="brand" to="/" onClick={() => setOpenAt(null)}>
          <span className="brand-mark"><Braces size={19} strokeWidth={2.5} /></span>
          DevResume
        </Link>
        <nav className="nav-main" aria-label="Main navigation">
          {links.map(({ to, label }) => <NavLink key={to} className="nav-link" to={to}>{label}</NavLink>)}
        </nav>
        <div className="nav-actions">
          <button className="icon-button" aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggle}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="nav-account">{accountLinks}</div>
          <button className="icon-button nav-menu-button" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} aria-controls="mobile-navigation" onClick={() => setOpenAt(mobileOpen ? null : pathname)}>
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <nav id="mobile-navigation" className="mobile-nav site-width" aria-label="Mobile navigation">
          {links.map(({ to, label }) => <NavLink key={to} className="nav-link" to={to} onClick={() => setOpenAt(null)}>{label}</NavLink>)}
          <div className="mobile-account">{accountLinks}</div>
        </nav>
      )}
    </header>
  )
}
