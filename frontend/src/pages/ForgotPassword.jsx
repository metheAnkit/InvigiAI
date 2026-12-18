import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FiArrowLeft, FiCheckCircle, FiExternalLink, FiMail, FiSend, FiShield } from 'react-icons/fi'
import api from '../services/api'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [resetLink, setResetLink] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [deliveryMode, setDeliveryMode] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async event => {
    event.preventDefault()
    setError('')
    setSuccess('')
    setResetLink('')
    setPreviewUrl('')
    setDeliveryMode('')

    if (!email.trim()) {
      setError('Please enter your registered email address.')
      return
    }

    setLoading(true)

    try {
      const response = await api.post('/auth/forgot-password', { email: email.trim() })
      setSuccess(response.data?.message || 'Password reset link sent.')
      setDeliveryMode(response.data?.deliveryMode || '')
      setResetLink(response.data?.resetLink || '')
      setPreviewUrl(response.data?.previewUrl || '')
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to send password reset link right now.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.22),transparent_28%),linear-gradient(135deg,#2563eb_0%,#1d4ed8_38%,#0f172a_100%)] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="flex items-center justify-center rounded-[2rem] border border-white/10 bg-white/10 p-8 text-white shadow-2xl shadow-slate-950/30 backdrop-blur">
          <div className="max-w-md space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-sky-100">
              <FiShield /> InvigiAI Secure Recovery
            </p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Reset your password safely.</h1>
            <p className="text-slate-200">
              Enter the email address linked to your InvigiAI account. We will generate a secure time-limited link so you can set a new password.
            </p>
            <div className="grid gap-3 text-sm text-slate-200 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">Reset links stay valid for 15 minutes and work once.</div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">Your existing UID and phone number remain unchanged.</div>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-center rounded-[2rem] bg-white p-8 shadow-soft">
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-sky-600">Forgot Password</p>
            <h2 className="mt-2 text-3xl font-black text-slate-900">Recover account access</h2>
            <p className="mt-2 text-slate-500">Enter your registered email address to receive a password reset link.</p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <FiMail /> Email Address
              </label>
              <input
                name="email"
                type="email"
                value={email}
                onChange={event => setEmail(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                placeholder="name@example.com"
                required
              />
            </div>

            {error && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            {success && (
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <p className="flex items-center gap-2 font-semibold">
                  <FiCheckCircle className="shrink-0 text-emerald-600" /> {success}
                </p>
                {deliveryMode !== 'smtp' && resetLink && (
                  <div className="rounded-xl border border-sky-200 bg-white p-3 text-xs text-slate-600">
                    <p className="font-semibold text-slate-800">
                      {previewUrl ? 'Test Email & Direct Reset Link:' : 'Direct Reset Link (SMTP not configured in backend/.env):'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={resetLink}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 font-semibold text-white transition hover:bg-sky-500"
                      >
                        Open Reset Password Page <FiExternalLink />
                      </a>
                      {previewUrl && (
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          View Email Preview <FiExternalLink />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3 font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <FiSend /> {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>

            <p className="text-center text-sm text-slate-500">
              Remembered your password?{' '}
              <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:text-sky-700">
                <FiArrowLeft /> Back to Login
              </Link>
            </p>
          </form>
        </section>
      </div>
    </div>
  )
}

export default ForgotPassword
