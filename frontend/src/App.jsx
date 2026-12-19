import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthPromptModal from './components/AuthPromptModal'
import Footer from './components/Footer'
import Navbar from './components/Navbar'
import Alerts from './pages/Alerts'
import Dashboard from './pages/Dashboard'
import ForgotPassword from './pages/ForgotPassword'
import LiveMonitoring from './pages/LiveMonitoring'
import Login from './pages/Login'
import PrivacyPolicy from './pages/PrivacyPolicy'
import Register from './pages/Register'
import Reports from './pages/Reports'
import ResetPassword from './pages/ResetPassword'
import SessionDetail from './pages/SessionDetail'
import Settings from './pages/Settings'
import TermsAndConditions from './pages/TermsAndConditions'
import { getStoredAuth } from './services/api'

const AppShell = ({ children }) => {
  const location = useLocation()
  const [isLoggedIn, setIsLoggedIn] = useState(() => Boolean(getStoredAuth()?.token))
  const [showAuthPrompt, setShowAuthPrompt] = useState(false)

  useEffect(() => {
    const syncAuth = () => setIsLoggedIn(Boolean(getStoredAuth()?.token))
    window.addEventListener('storage', syncAuth)
    window.addEventListener('auth-changed', syncAuth)
    return () => {
      window.removeEventListener('storage', syncAuth)
      window.removeEventListener('auth-changed', syncAuth)
    }
  }, [])

  const handleFeatureClickCapture = event => {
    if (isLoggedIn) return

    const target = event.target
    if (!(target instanceof Element)) return

    const interactiveEl = target.closest('button, a, input, select, textarea, [role="button"]')
    const isPointerTarget = window.getComputedStyle(target).cursor === 'pointer'

    if (interactiveEl || isPointerTarget) {
      event.preventDefault()
      event.stopPropagation()
      setShowAuthPrompt(true)
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <Navbar />
      <main onClickCapture={handleFeatureClickCapture} className="flex-1 px-4 pb-6 pt-24 sm:px-6 sm:pt-28 lg:px-8">
        <div key={location.pathname} className="animate-fade-up">
          {children}
        </div>
      </main>
      <Footer />
      <AuthPromptModal
        isOpen={showAuthPrompt}
        onClose={() => setShowAuthPrompt(false)}
      />
    </div>
  )
}

function App() {
  const location = useLocation()
  const authRoutes = ['/login', '/register', '/forgot-password', '/reset-password']

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname])

  if (authRoutes.includes(location.pathname)) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/live-monitoring" element={<LiveMonitoring />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/reports" element={<Reports />} />
        <Route
          path="/settings"
          element={getStoredAuth()?.token ? <Settings /> : <Navigate to="/login" replace />}
        />
        <Route path="/sessions/:id" element={<SessionDetail />} />
        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppShell>
  )
}

export default App
