import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  FiAlertTriangle,
  FiBarChart2,
  FiFileText,
  FiLogOut,
  FiSettings,
  FiUserPlus,
  FiVideo
} from 'react-icons/fi'
import api, { clearStoredAuth, getStoredAuth, updateStoredUser } from '../services/api'

const linkClass = ({ isActive }) =>
  [
    'flex items-center gap-3 rounded-2xl px-4 py-2 text-sm font-semibold transition',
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
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(getStoredAuth()?.token))
  const [userName, setUserName] = useState(() => {
    const auth = getStoredAuth()
    return extractSingleWordName(auth?.user)
  })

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
        .catch(() => { })
    }

    window.addEventListener('storage', syncUser)
    return () => window.removeEventListener('storage', syncUser)
  }, [])

  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: FiBarChart2 },
    { to: '/live-monitoring', label: 'Live Monitoring', icon: FiVideo },
    { to: '/alerts', label: 'Alerts', icon: FiAlertTriangle },
    { to: '/reports', label: 'Reports', icon: FiFileText },
    ...(isLoggedIn ? [{ to: '/settings', label: 'Settings', icon: FiSettings }] : [])
  ]

  return (
    <header className="fixed left-0 top-0 z-50 w-full border-b border-white/10 bg-slate-950/95 text-white shadow-2xl shadow-slate-950/25 backdrop-blur">
      <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="InvigiAI logo"
            className="h-12 w-12 rounded-2xl bg-white object-contain p-1 shadow-lg shadow-black/20"
          />
          <div>
            <div className="text-xl font-black tracking-tight">InvigiAI</div>
            <div className="text-xs text-slate-400">Examination Monitoring</div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-1 flex-wrap items-center justify-center gap-2">
          {items.map(item => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              <item.icon className="text-base" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Corner: User Profile & Logout (or Register when logged out) */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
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
                onClick={() => {
                  clearStoredAuth()
                  setIsLoggedIn(false)
                  setUserName('User')
                  navigate('/login')
                }}
                className="flex items-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 hover:text-rose-200"
                title="Logout"
              >
                <FiLogOut className="text-base" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="flex items-center gap-2 rounded-2xl bg-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
              title="Register"
            >
              <FiUserPlus className="text-base" />
              <span>Register</span>
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

export default Navbar
