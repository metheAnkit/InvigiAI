import { FiClock, FiCheckCircle, FiActivity, FiTrash2 } from 'react-icons/fi'

const SessionList = ({ sessions = [], onClear }) => {
  const activeCount = sessions.filter(s => s.status === 'active' || s.status === 'Active monitoring').length

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <FiClock /> Session List
          </h2>
          <p className="text-sm text-slate-500">Live & completed exam proctoring sessions</p>
        </div>
        <div className="flex items-center gap-2">
          {activeCount > 0 ? (
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200/60 px-3 py-1 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              {activeCount} Active
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              Idle
            </span>
          )}
          {sessions.length > 0 && onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              title="Clear all session history"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
        {sessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
            <FiCheckCircle className="mx-auto mb-2 text-2xl text-slate-300" />
            No monitoring sessions recorded yet. Click "Start Detection" in Live Monitoring.
          </div>
        ) : (
          sessions.map(session => {
            const id = session._id || session.id
            const title = session.name || session.title || 'Live Exam Session'
            const isActive = session.status === 'active' || session.status === 'Active monitoring'

            const startTime = session.startedAt
              ? new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : 'Live'
            const endTime = session.endedAt
              ? new Date(session.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : null

            return (
              <div
                key={id}
                className={[
                  'animate-fade-up rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
                  isActive
                    ? 'border-sky-300 bg-sky-50/70 shadow-sm'
                    : 'border-slate-200 bg-slate-50/60'
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900 truncate">
                      {isActive ? (
                        <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      ) : (
                        <span className="flex h-2 w-2 rounded-full bg-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{title}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <span
                        className={[
                          'font-semibold px-2 py-0.5 rounded-full text-[11px]',
                          isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200/80 text-slate-600'
                        ].join(' ')}
                      >
                        {isActive ? 'Active Monitoring' : 'Completed'}
                      </span>
                      {session.metadata?.cameraId && (
                        <span className="text-slate-400">
                          {session.metadata.cameraId === 'camera-1' ? 'Camera 01' : 'Camera 02'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0 whitespace-nowrap">
                    <div className="text-xs font-semibold text-slate-700">
                      {isActive ? `Started ${startTime}` : `${startTime}${endTime ? ` - ${endTime}` : ''}`}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {session.metadata?.totalStudents ? `${session.metadata.totalStudents} candidate` : '1 candidate'}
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

export default SessionList
