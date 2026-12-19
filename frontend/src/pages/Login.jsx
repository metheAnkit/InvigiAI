import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiEye, FiEyeOff, FiLock, FiLogIn, FiPhone, FiShield, FiUser } from 'react-icons/fi'
import api, { saveStoredAuth } from '../services/api'

const Login = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ uniqueId: '', phoneNumber: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const updateField = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post('/auth/login', form)
      saveStoredAuth(response.data)
      window.location.assign('/dashboard')
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to log in right now.')
      setLoading(false)
    }
  }

  return (
  <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.22),transparent_28%),linear-gradient(135deg,#2563eb_0%,#1d4ed8_38%,#0f172a_100%)] px-4 py-10 sm:px-6 lg:px-8">
    <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr] animate-fade-up">
      <section className="flex items-center justify-center rounded-[2rem] border border-white/10 bg-white/10 p-8 text-white shadow-2xl shadow-slate-950/30 backdrop-blur">
        <div className="max-w-md space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-sky-100">
            <FiShield /> InvigiAI Secure Access
          </p>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Login to monitor exams in real time.</h1>
          <p className="text-slate-200">
            Use your UID, phone number, and password to enter the control room. The styling follows the site palette with strong blue accents and clean white surfaces.
          </p>
          <div className="grid gap-3 text-sm text-slate-200 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">Live alerts, camera feeds, and reports stay in one place.</div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">Logout returns you to this auth area every time.</div>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] bg-white p-8 shadow-soft">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-sky-600">Login</p>
          <h2 className="mt-2 text-3xl font-black text-slate-900">Welcome back</h2>
          <p className="mt-2 text-slate-500">Sign in to continue to the dashboard.</p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiUser /> UID</label>
            <input name="uniqueId" value={form.uniqueId} onChange={updateField} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white" placeholder="INV-001" />
          </div>
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiPhone /> Phone Number</label>
            <input name="phoneNumber" value={form.phoneNumber} onChange={updateField} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white" placeholder="+91 98765 43210" />
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><FiLock /> Password</label>
              <Link to="/forgot-password" className="text-xs font-semibold text-sky-600 transition hover:text-sky-700 hover:underline">
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={updateField}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-11 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(prev => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FiEyeOff className="text-lg" /> : <FiEye className="text-lg" />}
              </button>
            </div>
          </div>

          {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}

          <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-70">
            <FiLogIn /> {loading ? 'Logging in...' : 'Login Now'}
          </button>

          <p className="text-center text-sm text-slate-500">
            Don’t have an account?{' '}
            <Link to="/register" className="font-semibold text-sky-600 hover:text-sky-700">
              Register now
            </Link>
          </p>
        </form>
      </section>
    </div>
  </div>
  )
}

export default Login
