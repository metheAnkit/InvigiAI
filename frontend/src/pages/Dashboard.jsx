import AlertPanel from '../components/AlertPanel'
import SessionList from '../components/SessionList'
import { useSocket } from '../context/SocketContext'
import { FiAlertCircle, FiAlertTriangle, FiCamera, FiCheckCircle, FiUsers, FiRadio } from 'react-icons/fi'
import { Link } from 'react-router-dom'

const Dashboard = () => {
  const { alerts, sessions, clearAllAlerts, clearAllSessions } = useSocket()

  const warningCount = alerts.filter(a => a.severity === 'warning').length
  const criticalCount = alerts.filter(a => a.severity === 'critical').length
  const activeSessionsCount = sessions.filter(s => s.status === 'active' || s.status === 'Active monitoring').length

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-[2rem] p-5 text-white shadow-soft sm:p-8"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(2,6,23,0.92) 0%, rgba(2,6,23,0.78) 40%, rgba(2,132,199,0.42) 100%), url('/dashboard-hero.svg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.18),transparent_35%)]" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="flex items-center gap-2 text-sm uppercase tracking-[0.3em] text-sky-200/80">
              <FiCamera /> Control Center
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              Intelligent Examination Monitoring
            </h1>
            <p className="mt-3 max-w-2xl text-slate-200">
              Monitor live webcam feeds, review pose and micro-motion anomalies, and track exam security in real time.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to="/live-monitoring"
              className="flex items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
            >
              <FiRadio /> Go to Live Feed
            </Link>
            <div className="flex items-center justify-center rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold text-white backdrop-blur">
              Live Alerts: {alerts.length}
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Exam Status',
            value: activeSessionsCount > 0 ? 'Active Monitoring' : 'Standby',
            tone: activeSessionsCount > 0 ? 'text-emerald-600' : 'text-slate-500',
            icon: FiCheckCircle
          },
          {
            label: 'Active Sessions',
            value: `${activeSessionsCount} of ${sessions.length}`,
            tone: activeSessionsCount > 0 ? 'text-sky-600' : 'text-slate-500',
            icon: FiUsers
          },
          {
            label: 'Suspicious Warnings',
            value: warningCount.toString(),
            tone: 'text-amber-600',
            icon: FiAlertTriangle
          },
          {
            label: 'Critical Anomalies',
            value: criticalCount.toString(),
            tone: 'text-rose-600',
            icon: FiAlertCircle
          }
        ].map(({ label, value, tone, icon: Icon }, idx) => (
          <div
            key={label}
            style={{ animationDelay: `${idx * 60}ms` }}
            className="animate-fade-up rounded-3xl border border-slate-200 bg-white p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
              <Icon /> {label}
            </div>
            <div className={['mt-3 text-3xl font-black', tone].join(' ')}>{value}</div>
          </div>
        ))}
      </section>

      {/* Live Alerts & Session List Grid */}
      <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <AlertPanel alerts={alerts} onClear={clearAllAlerts} />
        <SessionList sessions={sessions} onClear={clearAllSessions} />
      </section>
    </div>
  )
}

export default Dashboard
