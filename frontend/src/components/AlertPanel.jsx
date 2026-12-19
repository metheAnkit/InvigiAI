import { FiBell, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi'

const severityStyles = {
  critical: 'border-rose-200 bg-rose-50 text-rose-700',
  warning: 'border-amber-200 bg-amber-50 text-amber-700',
  resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700'
}

const AlertPanel = ({ alerts = [], onClear }) => (
  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <FiBell /> Recent Alerts
        </h2>
        <p className="text-sm text-slate-500">Live AI suspicious activity notifications</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/60 px-3 py-1 text-xs font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Live Feed ({alerts.length})
        </span>
        {alerts.length > 0 && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            Clear
          </button>
        )}
      </div>
    </div>

    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
      {alerts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
          <FiCheckCircle className="mx-auto mb-2 text-2xl text-emerald-500/70" />
          No suspicious alerts detected. Live monitoring is calm.
        </div>
      ) : (
        alerts.map(alert => {
          const key = alert._id || alert.id || `${alert.title}-${alert.time}`
          const timeStr = alert.time || (alert.createdAt ? new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now')

          return (
            <div
              key={key}
              className={[
                'animate-fade-up rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
                severityStyles[alert.severity] || 'border-slate-200 bg-slate-50 text-slate-700'
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <FiAlertTriangle className="text-base" />
                    {alert.title}
                  </div>
                  <div className="mt-1 text-xs opacity-90">{alert.subtitle || 'Anomaly triggered during live monitoring'}</div>
                </div>
                <div className="text-right whitespace-nowrap">
                  <div className="text-xs font-semibold opacity-90">{timeStr}</div>
                  {alert.confidence ? (
                    <div className="text-[10px] font-mono mt-0.5 opacity-75">{Math.round(alert.confidence)}% conf</div>
                  ) : null}
                </div>
              </div>
            </div>
          )
        })
      )}
    </div>
  </div>
)

export default AlertPanel
