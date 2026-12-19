import { useState } from 'react'
import { FiAlertTriangle, FiCheckCircle, FiShield, FiFilter, FiTrash2 } from 'react-icons/fi'
import { useSocket } from '../context/SocketContext'

const Alerts = () => {
  const { alerts, clearAllAlerts } = useSocket()
  const [filter, setFilter] = useState('all')

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true
    return alert.severity === filter
  })

  const clearAlerts = () => {
    clearAllAlerts()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-black text-slate-900">
            <FiAlertTriangle className="text-amber-500" /> Proctoring Alerts
          </h1>
          <p className="text-slate-500">Live AI suspicious behavior & anomaly incident feed</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'critical', 'warning', 'resolved'].map(f => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={[
                'rounded-2xl px-4 py-2 text-xs font-semibold capitalize transition',
                filter === f
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              ].join(' ')}
            >
              {f} ({f === 'all' ? alerts.length : alerts.filter(a => a.severity === f).length})
            </button>
          ))}
          {alerts.length > 0 && (
            <button
              type="button"
              onClick={clearAlerts}
              className="flex items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <FiTrash2 /> Clear All
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center">
            <FiCheckCircle className="mx-auto mb-3 text-3xl text-emerald-500" />
            <h3 className="text-lg font-bold text-slate-900">No alerts found</h3>
            <p className="mt-1 text-sm text-slate-500">
              {filter === 'all'
                ? 'No alerts have been generated yet. Start detection in Live Monitoring.'
                : `No alerts with severity "${filter}".`}
            </p>
          </div>
        ) : (
          filteredAlerts.map(alert => {
            const key = alert._id || alert.id || `${alert.title}-${alert.time}`
            const isCritical = alert.severity === 'critical'
            const isResolved = alert.severity === 'resolved'
            const timeStr = alert.time || (alert.createdAt ? new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live')

            return (
              <div
                key={key}
                className={[
                  'animate-fade-up rounded-3xl border bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
                  isCritical ? 'border-rose-200/80 bg-rose-50/20' : 'border-slate-200'
                ].join(' ')}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                      {isCritical ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-700">
                          <FiAlertTriangle /> Critical
                        </span>
                      ) : isResolved ? (
                        <span className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-700">
                          <FiCheckCircle /> Resolved
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                          <FiShield /> Warning
                        </span>
                      )}
                      {alert.confidence ? (
                        <span className="font-mono text-slate-500 font-medium">
                          Confidence: {Math.round(alert.confidence)}%
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2 text-lg font-bold text-slate-900">{alert.title}</div>
                    <div className="mt-0.5 text-sm text-slate-500">{alert.subtitle || 'Anomaly triggered during live monitoring'}</div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-semibold text-slate-600">{timeStr}</div>
                    <div className="text-xs text-slate-400">
                      {alert.sessionId ? `Session: ${alert.sessionId}` : 'Live Webcam'}
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default Alerts
