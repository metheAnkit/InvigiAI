const os = require('os')
const { Server } = require('socket.io')
const { customAlphabet } = require('nanoid')
const mlService = require('../services/mlService')
const Alert = require('../models/Alert')
const Session = require('../models/Session')
const {
  getIsMongoConnected,
  createAlert,
  createSession,
  updateSession,
  getSessions
} = require('../config/localStore')

const createRoomCode = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6)
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(url => url.trim().replace(/\/$/, ''))
  .concat(['http://localhost:3000', 'http://127.0.0.1:3000'])
  .filter(Boolean)

const isLocalhostUrl = url =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test((url || '').trim().replace(/\/$/, ''))

const isAllowedOrigin = origin => {
  const normalized = (origin || '').trim().replace(/\/$/, '')
  if (!normalized || allowedOrigins.includes(normalized)) return true
  if (/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(vercel\.app|netlify\.app|pages\.dev|onrender\.com)$/i.test(normalized)) {
    return true
  }
  return /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/i.test(
    normalized
  )
}

const getLanIpAddress = () => {
  const interfaces = os.networkInterfaces()
  for (const ifaceList of Object.values(interfaces)) {
    for (const iface of ifaceList || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address
      }
    }
  }
  return null
}

const cameraIds = new Set(['camera-1', 'camera-2'])

// Alert debounce cache: "cameraId:alertTitle" -> timestamp
const alertDebounceMap = new Map()
const ALERT_DEBOUNCE_MS = 4000

const createSocketServer = httpServer => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (isAllowedOrigin(origin)) {
          return callback(null, true)
        }
        return callback(new Error('Not allowed by CORS'))
      },
      methods: ['GET', 'POST']
    },
    maxHttpBufferSize: 5e6 // 5MB for base64 frames
  })

  const rooms = new Map()

  const createUniqueRoomCode = () => {
    let roomCode = createRoomCode()
    while (rooms.has(roomCode)) {
      roomCode = createRoomCode()
    }
    return roomCode
  }

  const buildInviteLink = (roomCode, socketOrigin) => {
    const cleanSocketOrigin = (socketOrigin || '').trim().replace(/\/$/, '')
    const configuredClient = (process.env.CLIENT_URL || '')
      .split(',')[0]
      .trim()
      .replace(/\/$/, '')

    let baseUrl = 'http://localhost:3000'

    if (cleanSocketOrigin && !isLocalhostUrl(cleanSocketOrigin)) {
      baseUrl = cleanSocketOrigin
    } else if (configuredClient && !isLocalhostUrl(configuredClient)) {
      baseUrl = configuredClient
    } else if (cleanSocketOrigin) {
      baseUrl = cleanSocketOrigin
    } else if (configuredClient) {
      baseUrl = configuredClient
    }

    // If baseUrl still points to localhost/127.0.0.1, swap it for the PC's LAN IP so phones can open it
    if (isLocalhostUrl(baseUrl)) {
      const lanIp = getLanIpAddress()
      if (lanIp) {
        baseUrl = baseUrl.replace(/localhost|127\.0\.0\.1/i, lanIp)
      }
    }

    return `${baseUrl}/live-monitoring?room=${roomCode}`
  }

  const getRoomInfo = roomCode =>
    rooms.get(`${roomCode || ''}`.trim().toUpperCase()) || null

  io.on('connection', socket => {
    socket.emit('socket:ready', { ok: true })

    // --- REAL-TIME FRAME ANALYSIS ---
    socket.on('frame:analyze', async (payload, ack) => {
      try {
        if (!payload || !payload.image) {
          if (typeof ack === 'function') ack({ ok: false, error: 'No image provided' })
          return
        }

        const cameraId = payload.camera_id || socket.data.cameraId || 'camera-1'
        const sessionId = payload.session_id || 'live-session'

        const result = await mlService.sendFrameForAnalysis({
          image: payload.image,
          camera_id: cameraId,
          session_id: sessionId
        })

        // Process alerts if detected by rules or trained Isolation Forest
        if (Array.isArray(result?.alerts) && result.alerts.length > 0) {
          const now = Date.now()

          for (const alertItem of result.alerts) {
            const debounceKey = `${cameraId}:${alertItem.title}`
            const lastEmitted = alertDebounceMap.get(debounceKey) || 0

            if (now - lastEmitted >= ALERT_DEBOUNCE_MS) {
              alertDebounceMap.set(debounceKey, now)

              const alertRecord = {
                title: alertItem.title,
                subtitle: alertItem.subtitle || `${cameraId === 'camera-1' ? 'Camera 01' : 'Camera 02'} - ${Math.round(alertItem.confidence || 75)}%`,
                severity: alertItem.severity || 'warning',
                confidence: alertItem.confidence || 75.0,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                sessionId: sessionId,
                resolved: false
              }

              // Save to MongoDB or local store
              let saved = null
              if (getIsMongoConnected()) {
                try {
                  saved = await Alert.create(alertRecord)
                } catch (_) {}
              }
              if (!saved) {
                saved = createAlert(alertRecord)
              }

              // Broadcast real alert immediately to all dashboards and alert pages
              io.emit('alert:new', {
                id: saved._id || saved.id,
                _id: saved._id || saved.id,
                title: saved.title,
                subtitle: saved.subtitle,
                severity: saved.severity,
                confidence: saved.confidence,
                time: saved.time,
                createdAt: saved.createdAt || new Date().toISOString()
              })
            }
          }
        }

        // Return analysis result to video feed for live HUD and skeleton overlay
        if (typeof ack === 'function') {
          ack({ ok: true, data: result })
        }
      } catch (err) {
        if (typeof ack === 'function') {
          ack({ ok: false, error: err.message })
        }
      }
    })

    // --- SESSION START & STOP ---
    socket.on('session:start', async (payload, ack) => {
      const cameraId = payload?.camera_id || 'camera-1'
      const sessionData = {
        name: payload?.name || `${cameraId === 'camera-1' ? 'Camera 01' : 'Camera 02'} Live Proctoring`,
        status: 'active',
        startedAt: new Date().toISOString(),
        metadata: {
          cameraId: cameraId,
          totalStudents: 1,
          suspiciousCount: 0
        }
      }

      let session = null
      if (getIsMongoConnected()) {
        try {
          session = await Session.create(sessionData)
        } catch (_) {}
      }
      if (!session) {
        session = createSession(sessionData)
      }

      const sid = session._id || session.id
      if (!socket.data.activeSessions) {
        socket.data.activeSessions = new Map()
      }
      socket.data.activeSessions.set(cameraId, sid)

      io.emit('session:new', session)
      if (typeof ack === 'function') ack({ ok: true, session })
    })

    socket.on('session:stop', async (payload, ack) => {
      const cameraId = payload?.camera_id || 'camera-1'
      let sessionId = payload?.session_id

      if (!sessionId && socket.data.activeSessions) {
        sessionId = socket.data.activeSessions.get(cameraId)
      }

      // If still not found by direct ID, locate the latest active session matching cameraId
      if (!sessionId) {
        const allSessions = getSessions()
        const activeOne = allSessions.find(
          s => (s.status === 'active' || s.status === 'Active monitoring') && s.metadata?.cameraId === cameraId
        )
        if (activeOne) {
          sessionId = activeOne._id || activeOne.id
        }
      }

      if (sessionId) {
        if (socket.data.activeSessions) {
          socket.data.activeSessions.delete(cameraId)
        }

        let updated = null
        if (getIsMongoConnected()) {
          try {
            updated = await Session.findByIdAndUpdate(
              sessionId,
              { status: 'completed', endedAt: new Date().toISOString() },
              { new: true }
            )
          } catch (_) {}
        }
        if (!updated) {
          updated = updateSession(sessionId, {
            status: 'completed',
            endedAt: new Date().toISOString()
          })
        }
        if (updated) {
          io.emit('session:updated', updated)
        }
      }
      if (typeof ack === 'function') ack({ ok: true })
    })

    // --- WEBRTC SIGNALING ROOMS ---
    socket.on('room:create', ({ cameraId } = {}, ack) => {
      const normalizedCameraId = cameraIds.has(cameraId) ? cameraId : 'camera-1'
      const roomCode = createUniqueRoomCode()
      rooms.set(roomCode, {
        roomCode,
        cameraId: normalizedCameraId,
        socketIds: new Set()
      })

      socket.data.roomCode = roomCode
      socket.data.cameraId = normalizedCameraId
      socket.data.role = 'initiator'
      socket.join(roomCode)
      rooms.get(roomCode).socketIds.add(socket.id)

      const payload = {
        roomCode,
        cameraId: normalizedCameraId,
        inviteLink: buildInviteLink(roomCode, socket.handshake.headers.origin),
        role: 'initiator',
        ok: true
      }

      if (typeof ack === 'function') {
        ack(payload)
      } else {
        socket.emit('room:created', payload)
      }
    })

    socket.on('room:join', ({ roomCode } = {}, ack) => {
      const code = `${roomCode || ''}`.trim().toUpperCase()
      const room = getRoomInfo(code)

      if (!code) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Room code is required' })
        return
      }

      if (!room) {
        if (typeof ack === 'function') ack({ ok: false, message: 'Invite code not found' })
        return
      }

      socket.data.roomCode = code
      socket.data.cameraId = room.cameraId
      socket.data.role = 'responder'
      socket.join(code)
      room.socketIds.add(socket.id)

      const payload = {
        ok: true,
        roomCode: code,
        cameraId: room.cameraId,
        inviteLink: buildInviteLink(code, socket.handshake.headers.origin),
        role: 'responder'
      }

      if (typeof ack === 'function') {
        ack(payload)
      } else {
        socket.emit('room:joined', payload)
      }
    })

    socket.on('peer:signal', ({ roomCode, cameraId, signal } = {}) => {
      const code = `${roomCode || socket.data.roomCode || ''}`.trim().toUpperCase()
      const room = getRoomInfo(code)
      const targetCameraId = cameraId || socket.data.cameraId || room?.cameraId

      if (!code || !signal || !room) {
        return
      }

      socket.to(code).emit('peer:signal', {
        roomCode: code,
        cameraId: targetCameraId,
        signal,
        from: socket.id
      })
    })

    socket.on('room:leave', roomCode => {
      const code = `${roomCode || socket.data.roomCode || ''}`.trim().toUpperCase()
      const room = getRoomInfo(code)

      if (!code || !room) {
        return
      }

      socket.leave(code)
      socket.to(code).emit('room:peer-left', { roomCode: code })
      room.socketIds.delete(socket.id)

      if (room.socketIds.size === 0) {
        rooms.delete(code)
      }

      if (socket.data.roomCode === code) {
        socket.data.roomCode = null
        socket.data.cameraId = null
        socket.data.role = null
      }
    })

    socket.on('disconnect', () => {
      const code = `${socket.data.roomCode || ''}`.trim().toUpperCase()
      const room = getRoomInfo(code)

      if (room) {
        room.socketIds.delete(socket.id)
        if (room.socketIds.size === 0) {
          rooms.delete(code)
        }
      }

      // Automatically complete any active sessions on disconnect
      if (socket.data.activeSessions && socket.data.activeSessions.size > 0) {
        for (const [camId, sid] of socket.data.activeSessions.entries()) {
          const updated = updateSession(sid, {
            status: 'completed',
            endedAt: new Date().toISOString()
          })
          if (updated) {
            io.emit('session:updated', updated)
          }
        }
        socket.data.activeSessions.clear()
      }
    })
  })

  return io
}

module.exports = createSocketServer
