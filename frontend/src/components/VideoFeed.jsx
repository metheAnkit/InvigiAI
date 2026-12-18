import { useEffect, useRef, useState, useCallback } from 'react'
import {
  FiCamera,
  FiCameraOff,
  FiVideo,
  FiActivity,
  FiEye,
  FiAlertTriangle,
  FiCheckCircle,
  FiCpu
} from 'react-icons/fi'

const VideoFeed = ({
  active = false,
  stream,
  latestAnalysis = null,
  fps = 0,
  detectionError = '',
  cameraId = 'camera-1',
  sessionId = 'live-session',
  title = 'Camera Feed',
  subtitle = 'Live video display area',
  onDetectionUpdate
}) => {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [showOverlay, setShowOverlay] = useState(true)

  // Draw overlay skeleton and HUD on the canvas
  const drawOverlay = useCallback(
    (data, width, height) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }

      ctx.clearRect(0, 0, width, height)

      if (!data || !showOverlay) return

      const isSuspicious = data.overall_status === 'critical' || data.anomaly?.is_anomaly
      const isWarning = data.overall_status === 'warning'
      const themeColor = isSuspicious ? '#ef4444' : isWarning ? '#f59e0b' : '#06b6d4'
      const glowColor = isSuspicious
        ? 'rgba(239, 68, 68, 0.45)'
        : isWarning
          ? 'rgba(245, 158, 11, 0.45)'
          : 'rgba(6, 182, 212, 0.45)'

      // 1. Draw Skeleton Lines
      const skeleton = data.pose?.skeleton || []
      if (skeleton.length > 0) {
        ctx.lineWidth = 3
        ctx.strokeStyle = themeColor
        ctx.lineCap = 'round'
        ctx.shadowColor = glowColor
        ctx.shadowBlur = 8

        skeleton.forEach(item => {
          let x1, y1, x2, y2

          if (item && item.from && item.to) {
            x1 = item.from.x * width
            y1 = item.from.y * height
            x2 = item.to.x * width
            y2 = item.to.y * height
          } else if (Array.isArray(item)) {
            const p1 = item[0]
            const p2 = item[1]
            if (p1 && p2) {
              x1 = (typeof p1 === 'object' && 'x' in p1 ? p1.x : p1[0]) * width
              y1 = (typeof p1 === 'object' && 'y' in p1 ? p1.y : p1[1]) * height
              x2 = (typeof p2 === 'object' && 'x' in p2 ? p2.x : p2[0]) * width
              y2 = (typeof p2 === 'object' && 'y' in p2 ? p2.y : p2[1]) * height
            }
          }

          if (x1 == null || isNaN(x1) || x2 == null || isNaN(x2)) return

          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.stroke()
        })
        ctx.shadowBlur = 0
      }

      // 2. Draw Landmark Keypoints
      const landmarks = data.pose?.landmarks || []
      landmarks.forEach(lm => {
        if (lm && lm.visibility > 0.25) {
          const x = lm.x * width
          const y = lm.y * height
          if (x == null || isNaN(x) || y == null || isNaN(y)) return

          ctx.beginPath()
          ctx.arc(x, y, 4, 0, 2 * Math.PI)
          ctx.fillStyle = '#ffffff'
          ctx.fill()
          ctx.lineWidth = 2
          ctx.strokeStyle = themeColor
          ctx.stroke()
        }
      })

      // 3. Draw Detected Objects (Cell Phone, Book, Laptop, etc.)
      const objects = data.objects || []
      objects.forEach(obj => {
        if (!obj || !obj.box || obj.label === 'person') return

        const [bx, by, bw, bh] = obj.box
        const x = bx * width
        const y = by * height
        const w = bw * width
        const h = bh * height

        ctx.save()
        ctx.lineWidth = 3
        ctx.strokeStyle = '#ef4444'
        ctx.shadowColor = 'rgba(239, 68, 68, 0.6)'
        ctx.shadowBlur = 10
        ctx.strokeRect(x, y, w, h)

        const labelText = `${obj.label.toUpperCase()} ${Math.round(obj.confidence)}%`
        ctx.font = 'bold 12px sans-serif'
        const textWidth = ctx.measureText(labelText).width
        const badgeHeight = 22
        const badgeWidth = textWidth + 14

        ctx.fillStyle = '#ef4444'
        ctx.fillRect(x, Math.max(0, y - badgeHeight), badgeWidth, badgeHeight)

        ctx.fillStyle = '#ffffff'
        ctx.fillText(labelText, x + 7, Math.max(0, y - badgeHeight) + 15)
        ctx.restore()
      })
    },
    [showOverlay]
  )

  // Attach stream to visible video element
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (active && stream) {
      if (video.srcObject !== stream) {
        video.srcObject = stream
      }
      video.play().catch(() => {})
    } else if (!active) {
      video.srcObject = null
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        ctx?.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
  }, [active, stream])

  // Redraw overlay when latestAnalysis changes
  useEffect(() => {
    if (!active) return

    const video = videoRef.current
    const displayW = video?.clientWidth || 640
    const displayH = video?.clientHeight || 440

    if (latestAnalysis) {
      drawOverlay(latestAnalysis, displayW, displayH)
      if (onDetectionUpdate) {
        onDetectionUpdate(latestAnalysis)
      }
    } else {
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        ctx?.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
  }, [active, latestAnalysis, drawOverlay, onDetectionUpdate])

  const isStreaming = active && !!stream
  const overallStatus = latestAnalysis?.overall_status || 'normal'
  const isSuspicious = overallStatus === 'critical' || latestAnalysis?.anomaly?.is_anomaly
  const isWarning = overallStatus === 'warning'

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-950 shadow-soft">
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 text-white/80">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <FiVideo /> {title}
          </div>
          <div className="text-xs text-slate-400">{subtitle}</div>
        </div>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <button
              type="button"
              onClick={() => setShowOverlay(prev => !prev)}
              className={[
                'rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                showOverlay
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                  : 'bg-white/10 text-slate-400'
              ].join(' ')}
            >
              {showOverlay ? 'HUD: ON' : 'HUD: OFF'}
            </button>
          )}
          <span
            className={[
              'flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold',
              isStreaming ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'
            ].join(' ')}
          >
            {isStreaming ? <FiCamera /> : <FiCameraOff />}
            {isStreaming ? `Live ${fps ? `â€¢ ${fps} FPS` : ''}` : 'Idle'}
          </span>
        </div>
      </div>

      {/* Main Video & Live HUD Container */}
      <div className="relative grid min-h-[440px] place-items-center bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.15),transparent_35%),linear-gradient(180deg,#020617,#0f172a)] text-slate-300">
        <div className="relative w-full h-[440px]">
          {/* Base Video */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={[
              'h-[440px] w-full object-cover',
              isStreaming ? 'opacity-100' : 'opacity-0'
            ].join(' ')}
          />

          {/* Skeleton Overlay Canvas */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          {/* Calibrating Badge (before first analysis frame arrives) */}
          {isStreaming && !latestAnalysis && !detectionError && (
            <div className="absolute top-3 left-3 flex items-center gap-2 rounded-xl border border-sky-400/30 bg-slate-950/80 px-3 py-2 text-xs text-sky-300 backdrop-blur shadow-lg">
              <span className="h-2 w-2 rounded-full bg-sky-400 animate-ping" />
              <span>AI Detection Engine Calibrating...</span>
            </div>
          )}

          {/* Error Banner (if ML service offline) */}
          {isStreaming && detectionError && (
            <div className="absolute top-3 left-3 right-3 flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/90 px-3 py-2 text-xs font-semibold text-rose-200 backdrop-blur shadow-lg">
              <FiAlertTriangle className="text-base text-rose-400 shrink-0" />
              <span>{detectionError}</span>
            </div>
          )}

          {/* Live HUD Badges (Pose, Micro-motion, Anomaly) */}
          {isStreaming && showOverlay && latestAnalysis && (
            <>
              {/* Top Left: Pose & Head Orientation */}
              <div className="absolute top-3 left-3 flex flex-col gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 p-2.5 text-xs backdrop-blur shadow-lg">
                <div className="flex items-center gap-1.5 font-bold text-sky-400 uppercase tracking-wider text-[10px]">
                  <FiActivity className="text-sm" /> Pose Estimation
                </div>
                <div className="flex items-center gap-2 text-slate-200">
                  <span>Landmarks:</span>
                  <span className="font-semibold text-emerald-400">
                    {latestAnalysis.pose_detected ? '33 Tracked' : 'None Detected'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <FiEye className="text-xs text-sky-300" />
                  <span>Head:</span>
                  <span
                    className={
                      latestAnalysis.pose?.head_orientation?.status === 'forward'
                        ? 'text-emerald-400 font-semibold'
                        : 'text-amber-400 font-semibold capitalize'
                    }
                  >
                    {latestAnalysis.pose?.head_orientation?.status?.replace('_', ' ') ||
                      'Calibrating'}
                  </span>
                </div>
              </div>

              {/* Top Right: Behavioral Anomaly (Isolation Forest) */}
              <div className="absolute top-3 right-3 flex flex-col gap-1.5 items-end rounded-xl border border-white/10 bg-slate-950/80 p-2.5 text-xs backdrop-blur shadow-lg">
                <div className="flex items-center gap-1.5 font-bold text-indigo-400 uppercase tracking-wider text-[10px]">
                  <FiCpu className="text-xs" /> Behavioral Anomaly
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-300">Confidence:</span>
                  <span
                    className={[
                      'font-mono font-bold px-1.5 py-0.5 rounded text-[11px]',
                      isSuspicious
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-300'
                    ].join(' ')}
                  >
                    {latestAnalysis.anomaly?.confidence != null
                      ? `${latestAnalysis.anomaly.confidence.toFixed(1)}%`
                      : 'Calibrating'}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-slate-400">
                  Score:{' '}
                  <span className="font-mono text-slate-200">
                    {latestAnalysis.anomaly?.anomaly_score ?? 0}
                  </span>
                </div>
              </div>

              {/* Bottom Left: Micro-motion Dynamics */}
              <div className="absolute bottom-3 left-3 flex flex-col gap-1 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-xs backdrop-blur shadow-lg">
                <div className="font-bold text-teal-400 uppercase tracking-wider text-[10px]">
                  Micro-Motion Analysis
                </div>
                <div className="flex items-center gap-2 text-slate-200">
                  <span>Level:</span>
                  <span className="font-semibold text-teal-300">
                    {latestAnalysis.micro_motion?.motion_level || 'Calibrating'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Wrist:{' '}
                  <span className="font-mono text-slate-200">
                    {latestAnalysis.micro_motion?.wrist_speed?.toFixed(3) || '0.000'}
                  </span>{' '}
                  â€¢ Head:{' '}
                  <span className="font-mono text-slate-200">
                    {latestAnalysis.micro_motion?.head_speed?.toFixed(3) || '0.000'}
                  </span>
                </div>
              </div>

              {/* Bottom Right: Status & Alert Badge */}
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                {isSuspicious ? (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/90 px-3 py-2 text-xs font-bold text-rose-200 backdrop-blur shadow-lg animate-pulse">
                    <FiAlertTriangle className="text-sm text-rose-400" />
                    <span>CRITICAL ALERT</span>
                  </div>
                ) : isWarning ? (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-500/50 bg-amber-950/90 px-3 py-2 text-xs font-bold text-amber-200 backdrop-blur shadow-lg">
                    <FiAlertTriangle className="text-sm text-amber-400" />
                    <span>WARNING: {latestAnalysis.alerts?.[0]?.title || 'Motion'}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/80 px-3 py-2 text-xs font-semibold text-emerald-300 backdrop-blur">
                    <FiCheckCircle className="text-sm text-emerald-400" />
                    <span>NORMAL POSTURE</span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Idle Placeholder */}
          {!isStreaming && (
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/5">
                  <FiCamera className="text-3xl text-slate-300" />
                </div>
                <div className="text-lg font-semibold text-white">Camera is off</div>
                <p className="mt-2 text-sm text-slate-400">
                  {active
                    ? 'Starting WebRTC camera...'
                    : 'Click "Start Detection" to activate AI proctoring.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default VideoFeed
