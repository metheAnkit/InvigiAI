import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  FiAlertTriangle,
  FiBarChart2,
  FiFileText,
  FiLogIn,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiUserPlus,
  FiVideo,
  FiX
} from 'react-icons/fi'
import api, { clearStoredAuth, getStoredAuth, updateStoredUser } from '../services/api'

const linkClass = ({ isActive }) =>
  [
    'flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-semibold transition whitespace-nowrap',
    isActive ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/25' : 'text-slate-200 hover:bg-white/10 hover:text-white'
  ].join(' ')

const extractSingleWordName = user => {
  const raw = user?.name || user?.uniqueId || ''
  const firstWord = raw.trim().split(/\s+/)[0]
  if (!firstWord) return 'User'
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1)
}

const Navbar = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(getStoredAuth()?.token))
  const [userName, setUserName] = useState(() => {
    const auth = getStoredAuth()
    return extractSingleWordName(auth?.user)
  })

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const syncUser = () => {
      const auth = getStoredAuth()
      const loggedIn = Boolean(auth?.token)
      setIsLoggedIn(loggedIn)
      if (auth?.user) {
        setUserName(extractSingleWordName(auth.user))
      } else {
        setUserName('User')
      }
    }

    syncUser()

    const auth = getStoredAuth()
    if (auth?.token) {
      api
        .get('/auth/me')
        .then(res => {
          if (res.data?.user) {
            setIsLoggedIn(true)
            setUserName(extractSingleWordName(res.data.user))
            updateStoredUser(res.data.user)
          }
        })
        .catch(() => {})
    }

    window.addEventListener('storage', syncUser)
    window.addEventListener('auth-changed', syncUser)
    return () => {
      window.removeEventListener('storage', syncUser)
      window.removeEventListener('auth-changed', syncUser)
    }
  }, [])

  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: FiBarChart2 },
    { to: '/live-monitoring', label: 'Live Monitoring', icon: FiVideo },
    { to: '/alerts', label: 'Alerts', icon: FiAlertTriangle },
    { to: '/reports', label: 'Reports', icon: FiFileText },
    ...(isLoggedIn ? [{ to: '/settings', label: 'Settings', icon: FiSettings }] : [])
  ]

  const handleLogout = () => {
    clearStoredAuth()
    setIsLoggedIn(false)
    setUserName('User')
    setMobileMenuOpen(false)
    navigate('/login')
  }

  return (
    <header className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-slate-950/95 text-white shadow-2xl shadow-slate-950/25 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:h-24 sm:px-6 lg:px-8">
        {/* Brand / Logo */}
        <div className="flex min-w-0 items-center gap-3">
          <img
            src="/logo.png"
            alt="InvigiAI logo"
            className="h-10 w-10 shrink-0 rounded-2xl bg-white object-contain p-1 shadow-lg shadow-black/20 transition-transform duration-300 hover:scale-105 sm:h-12 sm:w-12"
          />
          <div className="min-w-0">
            <div className="truncate text-lg font-black tracking-tight sm:text-xl">InvigiAI</div>
            <div className="hidden text-xs text-slate-400 sm:block">Examination Monitoring</div>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden flex-1 items-center justify-center gap-1.5 lg:flex">
          {items.map(item => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              <item.icon className="text-base" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Right Corner: User Profile & Logout (or Login + Register when logged out) */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {isLoggedIn ? (
            <>
              <div
                className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-semibold text-slate-200 shadow-sm backdrop-blur"
                title={`Logged in as ${userName}`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-xs font-bold text-white shadow-md shadow-sky-500/25">
                  {userName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[120px] truncate text-white">{userName}</span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
                title="Logout"
              >
                <FiLogOut className="text-base" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
                title="Login"
              >
                <FiLogIn className="text-base" />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="flex items-center gap-2 rounded-2xl bg-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
                title="Register"
              >
                <FiUserPlus className="text-base" />
                <span>Register</span>
              </button>
            </>
          )}
        </div>

        {/* Mobile / Tablet Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          {isLoggedIn && (
            <div
              className="flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white"
              title={`Logged in as ${userName}`}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 text-[11px] font-bold text-white">
                {userName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-[90px] truncate sm:inline">{userName}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-white transition hover:bg-white/10"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <FiX className="text-xl" /> : <FiMenu className="text-xl" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="animate-slide-down border-t border-white/10 bg-slate-950/98 px-4 pb-5 pt-3 shadow-2xl lg:hidden">
          <nav className="grid gap-1.5">
            {items.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={linkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                <item.icon className="text-base" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 border-t border-white/10 pt-4">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                <FiLogOut className="text-base" />
                <span>Logout ({userName})</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    navigate('/login')
                  }}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <FiLogIn className="text-base" />
                  <span>Login</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    navigate('/register')
                  }}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
                >
                  <FiUserPlus className="text-base" />
                  <span>Register</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
