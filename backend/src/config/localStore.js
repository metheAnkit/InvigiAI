const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const DATA_DIR = path.resolve(__dirname, '../../data')
const STORE_PATH = path.join(DATA_DIR, 'store.json')

let isMongoConnected = false

const setMongoConnected = val => {
  isMongoConnected = !!val
}

const getIsMongoConnected = () => isMongoConnected

const defaultData = {
  users: [],
  sessions: [
    {
      _id: 'default-session-1',
      id: 'default-session-1',
      name: 'Main Examination Hall A',
      status: 'completed',
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      endedAt: new Date().toISOString(),
      metadata: { totalStudents: 1, suspiciousCount: 0 },
      createdAt: new Date(Date.now() - 3600000).toISOString(),
      updatedAt: new Date().toISOString()
    }
  ],
  alerts: []
}

const initStore = () => {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true })
    }
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(defaultData, null, 2), 'utf8')
    }
  } catch (err) {
    console.error('[LocalStore] Error initializing:', err.message)
  }
}

initStore()

const readData = () => {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      initStore()
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8')
    return JSON.parse(raw)
  } catch (e) {
    return defaultData
  }
}

const writeData = data => {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8')
  } catch (e) {
    console.error('[LocalStore] Write error:', e.message)
  }
}

// User Store Helpers
const findUserById = id => {
  const data = readData()
  return data.users.find(u => u._id === id || u.id === id) || null
}

const findUserByQuery = query => {
  const data = readData()
  return data.users.find(u => {
    for (const [k, v] of Object.entries(query)) {
      if (k === '_id' && (u._id === v || u.id === v)) continue
      if (u[k] !== v) return false
    }
    return true
  }) || null
}

const userExists = query => {
  return !!findUserByQuery(query)
}

const createUser = userData => {
  const data = readData()
  const id = crypto.randomUUID()
  const user = {
    _id: id,
    id,
    ...userData,
    createdAt: new Date().toISOString()
  }
  data.users.push(user)
  writeData(data)
  return user
}

const updateUser = (id, updates) => {
  const data = readData()
  const idx = data.users.findIndex(u => u._id === id || u.id === id)
  if (idx !== -1) {
    data.users[idx] = {
      ...data.users[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    }
    writeData(data)
    return data.users[idx]
  }
  return null
}

// Session Store Helpers
const getSessions = () => {
  const data = readData()
  return (data.sessions || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

const createSession = sessionData => {
  const data = readData()
  const id = crypto.randomUUID()
  const session = {
    _id: id,
    id,
    name: sessionData.name || `Exam Session ${new Date().toLocaleTimeString()}`,
    status: sessionData.status || 'active',
    startedAt: sessionData.startedAt || new Date().toISOString(),
    endedAt: sessionData.endedAt || null,
    metadata: sessionData.metadata || { totalStudents: 1, suspiciousCount: 0 },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  data.sessions.unshift(session)
  writeData(data)
  return session
}

const updateSession = (id, updates) => {
  const data = readData()
  const idx = data.sessions.findIndex(s => s._id === id || s.id === id)
  if (idx !== -1) {
    data.sessions[idx] = {
      ...data.sessions[idx],
      ...updates,
      updatedAt: new Date().toISOString()
    }
    writeData(data)
    return data.sessions[idx]
  }
  return null
}

const deleteSession = id => {
  const data = readData()
  const idx = data.sessions.findIndex(s => s._id === id || s.id === id)
  if (idx !== -1) {
    const deleted = data.sessions.splice(idx, 1)[0]
    writeData(data)
    return deleted
  }
  return null
}

const clearSessions = () => {
  const data = readData()
  data.sessions = []
  writeData(data)
  return []
}

// Alert Store Helpers
const getAlerts = () => {
  const data = readData()
  return (data.alerts || []).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

const createAlert = alertData => {
  const data = readData()
  const id = crypto.randomUUID()
  const alert = {
    _id: id,
    id,
    sessionId: alertData.sessionId || null,
    title: alertData.title || 'Suspicious Activity',
    subtitle: alertData.subtitle || '',
    severity: alertData.severity || 'warning',
    confidence: alertData.confidence || 75.0,
    evidenceUrl: alertData.evidenceUrl || '',
    resolved: alertData.resolved || false,
    time: alertData.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: new Date().toISOString()
  }
  data.alerts.unshift(alert)
  if (data.alerts.length > 300) {
    data.alerts.pop()
  }
  writeData(data)
  return alert
}

const clearAlerts = () => {
  const data = readData()
  data.alerts = []
  writeData(data)
  return []
}

module.exports = {
  setMongoConnected,
  getIsMongoConnected,
  readData,
  findUserById,
  findUserByQuery,
  userExists,
  createUser,
  updateUser,
  getSessions,
  createSession,
  updateSession,
  deleteSession,
  clearSessions,
  getAlerts,
  createAlert,
  clearAlerts
}
