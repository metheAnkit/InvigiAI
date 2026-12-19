import { useNavigate } from 'react-router-dom'
import { FiLogIn, FiShield, FiUserPlus, FiX } from 'react-icons/fi'

const AuthPromptModal = ({ isOpen, onClose, title = 'Account Required', message }) => {
  const navigate = useNavigate()

  if (!isOpen) return null

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[100] flex min-h-screen items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-scale-in w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-slate-900 shadow-2xl"
        onClick={event => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
              <FiShield className="text-xl" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500">InvigiAI Secure Access</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <FiX className="text-lg" />
          </button>
        </div>

        <p className="text-sm text-slate-600">
          {message || (
            <>
              Please <span className="font-semibold text-slate-800">Login</span> or{' '}
              <span className="font-semibold text-slate-800">Register</span> to use this feature.
            </>
          )}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate('/login')
            }}
            className="flex items-center justify-center gap-2 rounded-2xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-500"
          >
            <FiLogIn /> Login
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate('/register')
            }}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
          >
            <FiUserPlus /> Register
          </button>
        </div>
      </div>
    </div>
  )
}

export default AuthPromptModal
