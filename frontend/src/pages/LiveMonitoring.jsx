import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import VideoFeed from '../components/VideoFeed'
import { useMonitoring } from '../context/MonitoringContext'
import { useSocket } from '../context/SocketContext'
import { FiCamera, FiCopy, FiExternalLink, FiLink, FiPauseCircle, FiPlayCircle, FiRadio } from 'react-icons/fi'

const LiveMonitoring = () => {
  const location = useLocation()
  const { alerts, socket } = useSocket()
  const {
    cameraSessions,
    roomStates,
    joinCode,
    setJoinCode,
    joinError,
    activeCameraCount,
    latestAlert,
    cameraCards,
    startCameraSession,
    stopCameraSession,
    handleCreateInvite,
    joinRoomByCode,
    updateRoomState
  } = useMonitoring()

  const autoJoinHandledRef = useRef(false)

  useEffect(() => {
    const roomCodeParam = new URLSearchParams(location.search).get('room')
    if (roomCodeParam && socket && !autoJoinHandledRef.current) {
      autoJoinHandledRef.current = true
      setJoinCode(roomCodeParam.trim().toUpperCase())
      joinRoomByCode(roomCodeParam)
    }
  }, [location.search, socket, joinRoomByCode, setJoinCode])

  const renderCameraRoom = cameraId => {
    const room = roomStates[cameraId]
    const camera = cameraCards.find(({ key }) => key === cameraId)
    if (!room || !camera) return null

    return (
      <div key={cameraId} className="space-y-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <FiCamera /> {camera.title} - {camera.subtitle}
            </div>
            <p className="mt-1 text-xs text-slate-500">This camera uses its own invite code and signaling room.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCreateInvite(cameraId)}
              className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Create Invite
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!room.inviteLink) return
                try {
                  if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(room.inviteLink)
                  } else {
                    const textArea = document.createElement('textarea')
                    textArea.value = room.inviteLink
                    document.body.appendChild(textArea)
                    textArea.select()
                    document.execCommand('copy')
                    document.body.removeChild(textArea)
                  }
                  updateRoomState(cameraId, { connectionStatus: 'Invite link copied' })
                } catch (_) {
                  updateRoomState(cameraId, { connectionStatus: 'Copy manually from box' })
                }
              }}
              disabled={!room.inviteLink}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiCopy /> Copy Link
            </button>
            {room.inviteLink && (
              <a
                href={room.inviteLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                <FiExternalLink /> Open Link
              </a>
            )}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
          <input
            value={room.roomCode}
            readOnly
            placeholder="Connection code will appear here"
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
          />
          <input
            value={room.inviteLink}
            readOnly
            placeholder="Invitation link will appear here"
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">
            Status: {room.connectionStatus}
          </span>
          {room.role && (
            <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">
              Role: {room.role}
            </span>
          )}
          {room.peerError && (
            <span className="rounded-full bg-rose-100 px-3 py-1 font-semibold text-rose-700">
              {room.peerError}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-black text-slate-900">
              <FiRadio /> Live Monitoring
            </h1>
            <p className="text-slate-500">Real-time AI-powered exam monitoring</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
              Active Cameras: {activeCameraCount}
            </span>
          </div>
        </div>

        <div className="mb-6 rounded-3xl border border-slate-200 bg-slate-50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <FiLink /> Signaling Server
              </h2>
              <p className="text-sm text-slate-500">
                Enter any invite code to join the correct camera room. Each camera can also generate its own invite separately.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <input
                value={joinCode}
                onChange={event => setJoinCode(event.target.value)}
                placeholder="Enter invite code to join any camera"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 sm:min-w-[240px]"
              />
              <button
                type="button"
                onClick={() => joinRoomByCode(joinCode)}
                className="w-full rounded-2xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-500 sm:w-auto"
              >
                Join Invite
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="rounded-full bg-white px-3 py-1 font-semibold text-slate-700">
              Status: {joinError ? 'Invite error' : 'Ready'}
            </span>
            {joinError && (
              <span className="rounded-full bg-rose-100 px-3 py-1 font-semibold text-rose-700">
                {joinError}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          {cameraCards.map(({ key, title, subtitle }) => {
            const session = cameraSessions[key]
            return (
              <div key={key} className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-semibold text-slate-700">
                  <div className="flex items-center gap-2">
                    <FiCamera /> {title} - {subtitle}
                  </div>
                  <div className="flex gap-2">
                    {session.active ? (
                      <button
                        type="button"
                        onClick={() => stopCameraSession(key)}
                        className="flex items-center gap-2 rounded-2xl bg-rose-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:bg-rose-600"
                      >
                        <FiPauseCircle /> Stop Detection
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startCameraSession(key)}
                        className="flex items-center gap-2 rounded-2xl bg-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-600"
                      >
                        <FiPlayCircle /> Start Detection
                      </button>
                    )}
                  </div>
                </div>

                <VideoFeed
                  active={session.active}
                  stream={session.stream}
                  latestAnalysis={session.latestAnalysis}
                  fps={session.fps}
                  detectionError={session.detectionError}
                  cameraId={key}
                  sessionId={session.sessionId || 'live-session'}
                  title={title}
                  subtitle={subtitle}
                />

                {session.error && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    {session.error}
                  </div>
                )}
                {renderCameraRoom(key)}
              </div>
            )
          })}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.7fr]">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
          <h2 className="text-xl font-bold text-slate-900">Latest Detection</h2>
          <p className="mt-4 text-slate-500">
            {latestAlert ? `${latestAlert.title} - ${latestAlert.subtitle}` : 'No detections yet. Start monitoring to begin.'}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
          <h2 className="text-xl font-bold text-slate-900">Session Stats</h2>
          <dl className="mt-4 space-y-3 text-sm text-slate-600">
            <div className="flex justify-between">
              <dt>Status</dt>
              <dd className="font-semibold text-slate-900">{activeCameraCount ? 'Active' : 'Inactive'}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Alerts Generated</dt>
              <dd className="font-semibold text-slate-900">{alerts.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Active Cameras</dt>
              <dd className="font-semibold text-slate-900">{activeCameraCount}</dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  )
}

export default LiveMonitoring
