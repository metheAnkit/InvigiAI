import { FiActivity } from 'react-icons/fi'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const data = [
  { time: '00:00', score: 12 },
  { time: '04:00', score: 18 },
  { time: '08:00', score: 28 },
  { time: '12:00', score: 45 },
  { time: '16:00', score: 32 },
  { time: '20:00', score: 21 }
]

const AnomalyScoreChart = () => (
  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
    <div className="mb-5">
      <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><FiActivity /> Anomaly Score</h2>
      <p className="text-sm text-slate-500">Real-time trend of detection confidence.</p>
    </div>

    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="time" stroke="#94a3b8" tickLine={false} axisLine={false} />
          <YAxis stroke="#94a3b8" tickLine={false} axisLine={false} />
          <Tooltip />
          <Area type="monotone" dataKey="score" stroke="#0284c7" strokeWidth={3} fill="url(#scoreGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  </div>
)

export default AnomalyScoreChart
