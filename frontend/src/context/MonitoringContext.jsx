import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import Peer from 'simple-peer'
import { useSocket } from './SocketContext'

const MonitoringContext = createContext(null)

export const cameraCards = [
  { key: 'camera-1', title: 'Camera 01', subtitle: 'Primary student stream' },
  { key: 'camera-2', title: 'Camera 02', subtitle: 'Secondary student stream' }
]

const createRoomState = () => ({
  roomCode: '',
  inviteLink: '',
  connectionStatus: 'Idle',
  role: '',
  peerError: ''
})

const createCameraSession = () => ({
  active: false,
  stream: null,
  sessionId: null,
  error: '',
  latestAnalysis: null,
  fps: 0,
  detectionError: ''
})

export const MonitoringProvider = ({ children }) => {
  const { socket, alerts } = useSocket()
  const latestAlert = alerts[0]

  const [cameraSessions, setCameraSessions] = useState({
    'camera-1': createCameraSession(),
    'camera-2': createCameraSession()
  })

  const [roomStates, setRoomStates] = useState({
    'camera-1': createRoomState(),
    'camera-2': createRoomState()
  })

  const [joinCode, setJoinCode] = useState('')
  const [joinError, setJoinError] = useState('')

  const peerRefs = useRef({ 'camera-1': null, 'camera-2': null })
  const offscreenVideoRefs = useRef({ 'camera-1': null, 'camera-2': null })
  const captureCanvasRef = useRef(null)
  const isAnalyzingRefs = useRef({ 'camera-1': false, 'camera-2': false })
  const lastFrameTimes = useRef({ 'camera-1': Date.now(), 'camera-2': Date.now() })

  const activeCameraCount = useMemo(
    () => Object.values(cameraSessions).filter(session => session.active).length,
    [cameraSessions]
  )

  const updateCameraSession = useCallback((cameraId, patch) => {
    setCameraSessions(current => ({
      ...current,
      [cameraId]: {
        ...current[cameraId],
        ...patch
      }
    }))
  }, [])

  const updateRoomState = useCallback((cameraId, patch) => {
    setRoomStates(current => ({
      ...current,
      [cameraId]: {
        ...current[cameraId],
        ...patch
      }
    }))
  }, [])

  const clearPeer = useCallback(cameraId => {
    if (peerRefs.current[cameraId]) {
      peerRefs.current[cameraId].destroy()
      peerRefs.current[cameraId] = null
    }
  }, [])

  const getCameraIdByRoomCode = useCallback(code => {
    const normalizedCode = `${code || ''}`.trim().toUpperCase()
    return cameraCards.find(({ key }) => roomStates[key].roomCode === normalizedCode)?.key || ''
  }, [roomStates])

  const createPeer = useCallback((cameraId, initiator, currentStream, roomCode) => {
    if (!socket || !roomCode || !currentStream) return

    clearPeer(cameraId)

    const peer = new Peer({
      initiator,
      trickle: true,
      stream: currentStream
    })

    peer.on('signal', signal => {
      socket.emit('peer:signal', { roomCode, cameraId, signal })
    })

    peer.on('connect', () => {
      updateRoomState(cameraId, { connectionStatus: 'Connected', peerError: '' })
    })

    peer.on('close', () => {
      updateRoomState(cameraId, { connectionStatus: 'Disconnected' })
    })

    peer.on('error', error => {
      updateRoomState(cameraId, { connectionStatus: 'Connection error', peerError: error.message })
    })

    peerRefs.current[cameraId] = peer
    updateRoomState(cameraId, { connectionStatus: initiator ? 'Waiting for partner' : 'Connecting', peerError: '' })
  }, [socket, clearPeer, updateRoomState])

  const startCameraSession = useCallback(async cameraId => {
    updateCameraSession(cameraId, { error: '', detectionError: '' })

    let currentSessionId = null

    if (socket) {
      socket.emit(
        'session:start',
        {
          camera_id: cameraId,
          name: `${cameraId === 'camera-1' ? 'Camera 01' : 'Camera 02'} Live Proctoring`
        },
        response => {
          if (response?.ok && response?.session) {
            currentSessionId = response.session._id || response.session.id
            updateCameraSession(cameraId, { sessionId: currentSessionId })
          }
        }
      )
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      const insecureNote =
        typeof window !== 'undefined' && !window.isSecureContext
          ? 'Camera access on a phone requires HTTPS (or an ngrok/localhost tunnel).'
          : 'WebRTC camera access is unavailable in this browser.'
      updateCameraSession(cameraId, { error: insecureNote })
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 } },
        audio: false
      })

      updateCameraSession(cameraId, { active: true, stream, sessionId: currentSessionId })

      // Attach to background offscreen video for continuous ML frame analysis
      const offscreenVideo = offscreenVideoRefs.current[cameraId]
      if (offscreenVideo) {
        offscreenVideo.srcObject = stream
        try {
          await offscreenVideo.play()
        } catch (_) {}
      }

      const room = roomStates[cameraId]
      if (room.roomCode && !peerRefs.current[cameraId]) {
        createPeer(cameraId, room.role === 'initiator', stream, room.roomCode)
      }
    } catch (err) {
      updateCameraSession(cameraId, {
        active: false,
        stream: null,
        error: 'Camera permission is required to start monitoring.'
      })
    }
  }, [socket, updateCameraSession, roomStates, createPeer])

  const stopCameraSession = useCallback(cameraId => {
    const session = cameraSessions[cameraId]

    if (socket) {
      socket.emit('session:stop', {
        camera_id: cameraId,
        session_id: session?.sessionId
      })
      if (roomStates[cameraId].roomCode) {
        socket.emit('room:leave', roomStates[cameraId].roomCode)
      }
    }

    clearPeer(cameraId)

    if (session?.stream) {
      session.stream.getTracks().forEach(track => track.stop())
    }

    const offscreenVideo = offscreenVideoRefs.current[cameraId]
    if (offscreenVideo) {
      offscreenVideo.srcObject = null
    }

    updateCameraSession(cameraId, {
      active: false,
      stream: null,
      sessionId: null,
      latestAnalysis: null,
      fps: 0,
      error: '',
      detectionError: ''
    })

    updateRoomState(cameraId, {
      roomCode: '',
      inviteLink: '',
      connectionStatus: 'Idle',
      role: '',
      peerError: ''
    })
  }, [cameraSessions, socket, roomStates, clearPeer, updateCameraSession, updateRoomState])

  const startDetection = useCallback(async () => {
    await Promise.all(cameraCards.map(({ key }) => startCameraSession(key)))
  }, [startCameraSession])

  const stopDetection = useCallback(() => {
    cameraCards.forEach(({ key }) => stopCameraSession(key))
    setJoinCode('')
    setJoinError('')
  }, [stopCameraSession])

  const handleCreateInvite = useCallback(cameraId => {
    if (!socket) {
      setJoinError('Signaling server is not available.')
      return
    }

    socket.emit('room:create', { cameraId }, payload => {
      updateRoomState(payload.cameraId || cameraId, {
        roomCode: payload.roomCode,
        inviteLink: payload.inviteLink,
        role: payload.role,
        connectionStatus: 'Invite ready',
        peerError: ''
      })
    })
  }, [socket, updateRoomState])

  const joinRoomByCode = useCallback(code => {
    if (!socket) {
      setJoinError('Signaling server is not available.')
      return
    }

    const normalizedCode = `${code || ''}`.trim().toUpperCase()
    if (!normalizedCode) {
      setJoinError('Please enter an invite code.')
      return
    }

    setJoinError('')
    socket.emit('room:join', { roomCode: normalizedCode }, payload => {
      if (!payload.ok) {
        setJoinError(payload.message || 'Invite code not found.')
        return
      }

      const targetCameraId = payload.cameraId || 'camera-1'
      updateRoomState(targetCameraId, {
        roomCode: payload.roomCode,
        inviteLink: payload.inviteLink,
        role: payload.role,
        connectionStatus: 'Joined, awaiting stream',
        peerError: ''
      })
    })
  }, [socket, updateRoomState])

  // Persistent WebRTC signaling listeners
  useEffect(() => {
    if (!socket) return undefined

    const handleRemoteSignal = ({ roomCode, cameraId, signal }) => {
      const targetCameraId = cameraId || getCameraIdByRoomCode(roomCode)
      if (targetCameraId && peerRefs.current[targetCameraId]) {
        peerRefs.current[targetCameraId].signal(signal)
      }
    }

    const handlePeerLeft = ({ roomCode, cameraId }) => {
      const targetCameraId = cameraId || getCameraIdByRoomCode(roomCode)
      if (targetCameraId) {
        updateRoomState(targetCameraId, { connectionStatus: 'Peer disconnected' })
      }
    }

    socket.on('peer:signal', handleRemoteSignal)
    socket.on('room:peer-left', handlePeerLeft)

    return () => {
      socket.off('peer:signal', handleRemoteSignal)
      socket.off('room:peer-left', handlePeerLeft)
    }
  }, [socket, getCameraIdByRoomCode, updateRoomState])

  // Continuous background frame capture loop (~2 FPS) for all active cameras
  useEffect(() => {
    const intervalMs = 500

    const sendFrameForCamera = async cameraId => {
      const session = cameraSessions[cameraId]
      if (!session.active || !session.stream) return
      if (isAnalyzingRefs.current[cameraId]) return

      const video = offscreenVideoRefs.current[cameraId]
      if (!video || video.readyState < 2 || video.paused || video.ended) return

      const vw = video.videoWidth || 640
      const vh = video.videoHeight || 360

      let captureCanvas = captureCanvasRef.current
      if (!captureCanvas) {
        captureCanvas = document.createElement('canvas')
        captureCanvasRef.current = captureCanvas
      }

      const targetW = 640
      const targetH = Math.round((vh / vw) * targetW) || 360
      if (captureCanvas.width !== targetW || captureCanvas.height !== targetH) {
        captureCanvas.width = targetW
        captureCanvas.height = targetH
      }

      const ctx = captureCanvas.getContext('2d')
      if (!ctx) return

      ctx.drawImage(video, 0, 0, targetW, targetH)
      const base64Image = captureCanvas.toDataURL('image/jpeg', 0.6)

      isAnalyzingRefs.current[cameraId] = true
      const safetyTimeout = setTimeout(() => {
        isAnalyzingRefs.current[cameraId] = false
      }, 5000)

      const handleResult = data => {
        clearTimeout(safetyTimeout)
        isAnalyzingRefs.current[cameraId] = false
        if (!data) return

        const now = Date.now()
        const delta = (now - lastFrameTimes.current[cameraId]) / 1000
        lastFrameTimes.current[cameraId] = now
        const currentFps = delta > 0 ? Math.round(1 / delta) : 0

        updateCameraSession(cameraId, {
          latestAnalysis: data,
          fps: currentFps,
          detectionError: ''
        })
      }

      if (socket && socket.connected) {
        socket.emit(
          'frame:analyze',
          {
            image: base64Image,
            camera_id: cameraId,
            session_id: session.sessionId || 'live-session'
          },
          response => {
            if (response && response.ok && response.data) {
              handleResult(response.data)
            } else {
              clearTimeout(safetyTimeout)
              isAnalyzingRefs.current[cameraId] = false
              if (response?.error) {
                updateCameraSession(cameraId, { detectionError: response.error })
              }
            }
          }
        )
      } else {
        // HTTP fallback to port 8000
        try {
          const res = await fetch('http://localhost:8000/detect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              image: base64Image,
              camera_id: cameraId,
              session_id: session.sessionId || 'live-session'
            })
          })
          if (res.ok) {
            const data = await res.json()
            handleResult(data)
          } else {
            clearTimeout(safetyTimeout)
            isAnalyzingRefs.current[cameraId] = false
            updateCameraSession(cameraId, { detectionError: `ML service HTTP ${res.status}` })
          }
        } catch (_) {
          clearTimeout(safetyTimeout)
          isAnalyzingRefs.current[cameraId] = false
          updateCameraSession(cameraId, { detectionError: 'ML Service Offline' })
        }
      }
    }

    const timer = setInterval(() => {
      cameraCards.forEach(({ key }) => {
        sendFrameForCamera(key)
      })
    }, intervalMs)

    return () => clearInterval(timer)
  }, [cameraSessions, socket, updateCameraSession])

  const value = useMemo(
    () => ({
      cameraSessions,
      roomStates,
      joinCode,
      setJoinCode,
      joinError,
      setJoinError,
      activeCameraCount,
      latestAlert,
      cameraCards,
      startCameraSession,
      stopCameraSession,
      startDetection,
      stopDetection,
      handleCreateInvite,
      joinRoomByCode,
      updateRoomState
    }),
    [
      cameraSessions,
      roomStates,
      joinCode,
      joinError,
      activeCameraCount,
      latestAlert,
      startCameraSession,
      stopCameraSession,
      startDetection,
      stopDetection,
      handleCreateInvite,
      joinRoomByCode,
      updateRoomState
    ]
  )

  return (
    <MonitoringContext.Provider value={value}>
      {children}
      {/* Hidden offscreen videos for continuous background ML frame processing */}
      <div style={{ display: 'none' }} aria-hidden="true">
        {cameraCards.map(({ key }) => (
          <video
            key={key}
            ref={el => {
              offscreenVideoRefs.current[key] = el
            }}
            autoPlay
            playsInline
            muted
          />
        ))}
      </div>
    </MonitoringContext.Provider>
  )
}

export const useMonitoring = () => {
  const context = useContext(MonitoringContext)
  if (!context) {
    throw new Error('useMonitoring must be used within a MonitoringProvider')
  }
  return context
}
