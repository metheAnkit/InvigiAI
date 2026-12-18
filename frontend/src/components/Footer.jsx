import { Link } from 'react-router-dom'

const Footer = () => {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="border-t border-slate-200/80 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <p className="text-center sm:text-left">
          &copy; {currentYear} InvigiAI. Intelligent Exam Monitoring System. All rights reserved.
        </p>

        <div className="flex items-center gap-6">
          <Link
            to="/terms-and-conditions"
            className="font-medium text-slate-600 transition hover:text-sky-600 hover:underline"
          >
            Terms and Conditions
          </Link>
          <Link
            to="/privacy-policy"
            className="font-medium text-slate-600 transition hover:text-sky-600 hover:underline"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  )
}

export default Footer
