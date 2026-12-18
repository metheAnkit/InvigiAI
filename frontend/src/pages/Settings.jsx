import { useEffect, useState } from 'react'
import {
  FiCheckCircle,
  FiEdit2,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiPhone,
  FiSave,
  FiSettings,
  FiShield,
  FiUser
} from 'react-icons/fi'
import api, { getStoredAuth, updateStoredUser } from '../services/api'

const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!$@%]).{8,}$/

const Settings = () => {
  const [editingProfile, setEditingProfile] = useState(false)
  const [showPasswordFields, setShowPasswordFields] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [form, setForm] = useState({
    uid: '',
    name: '',
    phoneNumber: '',
    email: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const loadProfile = async () => {
      const storedAuth = getStoredAuth()

      if (storedAuth?.user) {
        const u = storedAuth.user
        setForm(current => ({
          ...current,
          uid: u.uniqueId || '',
          name: u.name || '',
          phoneNumber: u.phoneNumber || '',
          email: u.email || ''
        }))
      }

      if (!storedAuth?.token) {
        return
      }

      try {
        const response = await api.get('/auth/me')
        const user = response.data?.user
        if (user) {
          updateStoredUser(user)
          setForm(current => ({
            ...current,
            uid: user.uniqueId || '',
            name: user.name || '',
            phoneNumber: user.phoneNumber || '',
            email: user.email || '',
            newPassword: '',
            confirmPassword: ''
          }))
        }
      } catch {
        // Fallback to local stored auth silently
      }
    }

    loadProfile()
  }, [])

  const updateField = event => {
    const { name, value } = event.target
    setForm(current => ({ ...current, [name]: value }))
  }

  const handleSave = async event => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.name.trim()) {
      setError('Name cannot be empty.')
      return
    }

    if (!form.email.trim()) {
      setError('Email cannot be empty.')
      return
    }

    if (!form.phoneNumber.trim()) {
      setError('Phone number cannot be empty.')
      return
    }

    if (showPasswordFields && form.newPassword) {
      if (!passwordPattern.test(form.newPassword)) {
        setError(
          'Password must be at least 8 characters and include letters, numbers, and special symbols (!, $, @, %)'
        )
        return
      }

      if (form.newPassword !== form.confirmPassword) {
        setError('New Password and Confirm Password must match.')
        return
      }
    }

    setLoading(true)

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phoneNumber: form.phoneNumber.trim(),
        ...(showPasswordFields && form.newPassword.trim()
          ? {
              newPassword: form.newPassword.trim(),
              confirmPassword: form.confirmPassword.trim()
            }
          : {})
      }

      const response = await api.put('/auth/me', payload)
      const user = response.data?.user

      if (user) {
        updateStoredUser(user)
        setForm(current => ({
          ...current,
          name: user.name,
          email: user.email,
          phoneNumber: user.phoneNumber,
          newPassword: '',
          confirmPassword: ''
        }))
      }

      setEditingProfile(false)
      setShowPasswordFields(false)
      setSuccess('Settings and profile information saved successfully.')

      // Trigger navbar profile refresh
      window.dispatchEvent(new Event('storage'))
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to save settings right now.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-4xl items-center justify-center px-4 py-8">
      <form
        onSubmit={handleSave}
        className="w-full space-y-6 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft"
      >
        <div className="border-b border-slate-100 pb-6">
          <h1 className="flex items-center gap-2.5 text-2xl font-black text-slate-900 sm:text-3xl">
            <FiSettings className="text-sky-600" /> Account Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your personal credentials, contact info, and security details.
          </p>
        </div>

        {/* Profile Information Card */}
        <div className="rounded-3xl border border-slate-200 bg-slate-50/50 p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <FiUser className="text-sky-600" /> Profile Information
              </div>
              <p className="text-xs text-slate-500">
                Your institutional UID, full name, email, and Indian mobile number.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProfile(prev => !prev)
                setError('')
                setSuccess('')
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <FiEdit2 /> {editingProfile ? 'Cancel Editing' : 'Edit Information'}
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* UID */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <FiShield className="text-sky-600" /> Institutional UID
              </label>
              <input
                value={form.uid}
                readOnly
                className="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 outline-none cursor-not-allowed placeholder:font-normal placeholder:text-slate-400"
                placeholder="INV-001"
                title="UID format is INV-001 (Institutional Identifier)"
              />
            </div>

            {/* Full Name */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <FiUser className="text-sky-600" /> Full Name
              </label>
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                readOnly={!editingProfile}
                className={[
                  'w-full rounded-2xl border px-4 py-3 text-sm outline-none transition',
                  editingProfile
                    ? 'border-sky-300 bg-white text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
                    : 'border-slate-200 bg-slate-100 text-slate-700 cursor-not-allowed'
                ].join(' ')}
                placeholder="Name"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <FiPhone className="text-sky-600" /> Phone Number
              </label>
              <input
                name="phoneNumber"
                value={form.phoneNumber}
                onChange={updateField}
                readOnly={!editingProfile}
                className={[
                  'w-full rounded-2xl border px-4 py-3 text-sm outline-none transition',
                  editingProfile
                    ? 'border-sky-300 bg-white text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
                    : 'border-slate-200 bg-slate-100 text-slate-700 cursor-not-allowed'
                ].join(' ')}
                placeholder="+91 98765 43210"
              />
            </div>

            {/* Email */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <FiMail className="text-sky-600" /> Email Address
              </label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                readOnly={!editingProfile}
                className={[
                  'w-full rounded-2xl border px-4 py-3 text-sm outline-none transition',
                  editingProfile
                    ? 'border-sky-300 bg-white text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
                    : 'border-slate-200 bg-slate-100 text-slate-700 cursor-not-allowed'
                ].join(' ')}
                placeholder="name@example.com"
              />
            </div>
          </div>
        </div>

        {/* Change / Reset Password Card */}
        <div className="rounded-3xl border border-slate-200 bg-slate-50/50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <FiLock className="text-sky-600" /> Security & Password
              </div>
              <p className="text-xs text-slate-500">
                Reset your account password (at least 8 chars with letters, numbers, and symbols).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPasswordFields(prev => !prev)
                setError('')
                setSuccess('')
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <FiLock /> {showPasswordFields ? 'Hide Password Form' : 'Reset Password'}
            </button>
          </div>

          {showPasswordFields && (
            <div className="mt-5 grid gap-4 border-t border-slate-200/60 pt-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <FiLock /> New Password
                </label>
                <div className="relative">
                  <input
                    name="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    value={form.newPassword}
                    onChange={updateField}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(prev => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition p-1"
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <FiEyeOff className="text-lg" /> : <FiEye className="text-lg" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <FiLock /> Confirm New Password
                </label>
                <div className="relative">
                  <input
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={updateField}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    placeholder="Confirm new password"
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
            </div>
          )}
        </div>

        {/* Action & Feedback Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <div className="text-sm">
            {error && <span className="font-medium text-rose-600">{error}</span>}
            {success && (
              <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                <FiCheckCircle /> {success}
              </span>
            )}
          </div>

          {(editingProfile || showPasswordFields) && (
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <FiSave /> {loading ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

export default Settings
