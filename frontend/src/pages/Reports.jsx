import { useMemo } from 'react'
import { FiDownload, FiFileText, FiUsers, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi'
import { useSocket } from '../context/SocketContext'

const buildCsv = rows => {
  const headers = ['UID / Camera', 'Session Name', 'Total Alerts', 'Looking Away', 'Head Down', 'Hand Near Face / Device', 'Behavioral Anomaly']
  const lines = [headers.join(',')]

  rows.forEach(row => {
    lines.push([
      `"${row.uid}"`,
      `"${row.name}"`,
      row.alerts,
      row.lookingAway,
      row.headDown,
      row.handNearFace,
      row.behavioralAnomaly
    ].join(','))
  })

  return lines.join('\n')
}

const downloadFile = (filename, content, type = 'text/csv;charset=utf-8;') => {
  const blob = new Blob([content], { type })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(link.href)
}

const Reports = () => {
  const { alerts, sessions } = useSocket()

  // Generate dynamic student / camera report rows from real live monitoring alerts
  const studentReports = useMemo(() => {
    const cameraMap = {
      'camera-1': {
        uid: 'CAM-01 (Primary)',
        name: 'Primary Student Desk',
        alerts: 0,
        lookingAway: 0,
        headDown: 0,
        handNearFace: 0,
        behavioralAnomaly: 0
      },
      'camera-2': {
        uid: 'CAM-02 (Secondary)',
        name: 'Secondary Student Desk',
        alerts: 0,
        lookingAway: 0,
        headDown: 0,
        handNearFace: 0,
        behavioralAnomaly: 0
      }
    }

    alerts.forEach(alert => {
      const subtitle = (alert.subtitle || '').toLowerCase()
      const title = (alert.title || '').toLowerCase()

      const targetCam = subtitle.includes('camera 02') || subtitle.includes('camera-2') ? 'camera-2' : 'camera-1'
      const record = cameraMap[targetCam]

      record.alerts += 1
      if (title.includes('looking away')) {
        record.lookingAway += 1
      } else if (title.includes('head down')) {
        record.headDown += 1
      } else if (title.includes('hand') || title.includes('device') || title.includes('phone')) {
        record.handNearFace += 1
      } else if (title.includes('behavioral') || title.includes('anomaly') || title.includes('rapid')) {
        record.behavioralAnomaly += 1
      }
    })

    return Object.values(cameraMap)
  }, [alerts])

  const totals = useMemo(() => ({
    students: studentReports.length,
    alerts: studentReports.reduce((sum, item) => sum + item.alerts, 0),
    anomalies: studentReports.reduce((sum, item) => sum + item.behavioralAnomaly, 0)
  }), [studentReports])

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-black text-slate-900">
            <FiFileText /> Examination Reports
          </h1>
          <p className="text-slate-500">
            Download real-time AI monitoring audit logs and incident summaries in CSV format.
          </p>
        </div>
        <button
          onClick={() => downloadFile(`invigi-ai-exam-report-${Date.now()}.csv`, buildCsv(studentReports))}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400 sm:w-auto"
        >
          <FiDownload /> Download Full Report
        </button>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          ['Monitored Stations', totals.students, FiUsers, 'text-sky-600'],
          ['Live Alerts Logged', totals.alerts, FiAlertTriangle, totals.alerts > 0 ? 'text-amber-600' : 'text-slate-600'],
          ['Behavioral Anomalies', totals.anomalies, FiFileText, totals.anomalies > 0 ? 'text-rose-600' : 'text-slate-600']
        ].map(([label, value, Icon, colorClass], idx) => (
          <div
            key={label}
            style={{ animationDelay: `${idx * 60}ms` }}
            className="animate-fade-up rounded-3xl border border-slate-200 bg-white p-5 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg"
          >
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Icon /> {label}
            </div>
            <div className={['mt-2 text-3xl font-black', colorClass].join(' ')}>{value}</div>
          </div>
        ))}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Station Audit Logs</h2>
            <p className="text-sm text-slate-500">
              Live statistics dynamically compiled from pose estimation, micro-motion, and Isolation Forest detections.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {studentReports.map(student => (
            <div
              key={student.uid}
              className="animate-fade-up flex flex-col gap-4 rounded-2xl border border-slate-200 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md lg:flex-row lg:items-center lg:justify-between"
            >
              <div>
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span>{student.name}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {student.uid}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>Total Alerts: <strong className="text-slate-900">{student.alerts}</strong></span>
                  <span>Looking Away: <strong className="text-amber-700">{student.lookingAway}</strong></span>
                  <span>Head Down: <strong className="text-amber-700">{student.headDown}</strong></span>
                  <span>Hand to Face: <strong className="text-rose-700">{student.handNearFace}</strong></span>
                  <span>Anomalies: <strong className="text-rose-700">{student.behavioralAnomaly}</strong></span>
                </div>
              </div>

              <button
                onClick={() => downloadFile(`${student.uid.replace(/\s+/g, '_')}-report.csv`, buildCsv([student]))}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <FiDownload /> Export CSV
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default Reports
