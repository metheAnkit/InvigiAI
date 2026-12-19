import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiEye, FiEyeOff, FiLock, FiMail, FiPhone, FiShield, FiUser, FiUserPlus } from 'react-icons/fi'
import api, { saveStoredAuth } from '../services/api'

const Register = () => {
  const [form, setForm] = useState({ uniqueId: '', name: '', email: '', phoneNumber: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const updateField = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')

    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password must match.')
      return
    }

    setLoading(true)

    try {
      const response = await api.post('/auth/register', form)
      saveStoredAuth(response.data)
      window.location.assign('/dashboard')
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to register right now.')
      setLoading(false)
    }
  }

  return (
  <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.22),transparent_28%),linear-gradient(135deg,#2563eb_0%,#1d4ed8_38%,#0f172a_100%)] px-4 py-10 sm:px-6 lg:px-8">
    <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr] animate-fade-up">
      <section className="rounded-[2rem] bg-white p-8 shadow-soft">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-sky-600">Register</p>
          <h2 className="mt-2 text-3xl font-black text-slate-900">Create your account</h2>
          <p className="mt-2 text-slate-500">Fill in UID, Name, Email, Phone Number, Password, and Confirm Password.</p>
        </div>

        <form className="grid gap-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
              <span className="flex items-center gap-2"><FiUser /> UID</span>
              <span className="text-xs text-slate-400 font-normal">Format: INV-XXX (e.g. INV-001)</span>
            </label>
            <input name="uniqueId" value={form.uniqueId} onChange={updateField} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white" placeholder="INV-001" />
          </div>
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiUserPlus /> Full Name</label>
            <input name="name" value={form.name} onChange={updateField} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white" placeholder="Name" />
          </div>
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiMail /> Email</label>
            <input name="email" type="email" value={form.email} onChange={updateField} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white" placeholder="name@example.com" />
          </div>
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiPhone /> Phone Number</label>
            <input name="phoneNumber" value={form.phoneNumber} onChange={updateField} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white" placeholder="+91 98765 43210" />
          </div>
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiLock /> Password</label>
            <div className="relative">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={updateField}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-11 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                placeholder="Create a password"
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
          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700"><FiLock /> Confirm Password</label>
            <div className="relative">
              <input
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={updateField}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-11 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                placeholder="Confirm password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(prev => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1"
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? <FiEyeOff className="text-lg" /> : <FiEye className="text-lg" />}
              </button>
            </div>
          </div>

          {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}

          <button disabled={loading} className="flex items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-70">
            <FiUserPlus /> {loading ? 'Registering...' : 'Register Now'}
          </button>
          <p className="text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-sky-600 hover:text-sky-700">
              Login now
            </Link>
          </p>
        </form>
      </section>

      <section className="flex items-center justify-center rounded-[2rem] border border-white/10 bg-white/10 p-8 text-white shadow-2xl shadow-slate-950/30 backdrop-blur">
        <div className="max-w-md space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-sky-100">
            <FiShield /> Secure Registration
          </p>
          <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Join the monitoring platform safely.</h1>
          <p className="text-slate-200">
            The form follows the same blue and white theme as the rest of the website while keeping the reference-style card layout.
          </p>
          <div className="grid gap-3 text-sm text-slate-200 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">UID, name, email, phone number, password, and confirm password.</div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-4">Use the login link after registering to enter the dashboard.</div>
          </div>
        </div>
      </section>
    </div>
  </div>
  )
}

export default Register
