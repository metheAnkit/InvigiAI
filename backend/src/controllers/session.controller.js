const Session = require('../models/Session')
const {
  getIsMongoConnected,
  getSessions,
  createSession: localCreateSession,
  updateSession: localUpdateSession,
  deleteSession: localDeleteSession,
  clearSessions: localClearSessions
} = require('../config/localStore')

const listSessions = async (_req, res) => {
  try {
    if (getIsMongoConnected()) {
      const sessions = await Session.find().sort({ createdAt: -1 }).limit(50)
      return res.json(sessions)
    }
  } catch (e) {
    console.warn('[Session] Mongo query failed, falling back to local store:', e.message)
  }

  const sessions = getSessions()
  res.json(sessions)
}

const createSession = async (req, res) => {
  try {
    if (getIsMongoConnected()) {
      const session = await Session.create(req.body)
      req.io?.emit('session:new', session)
      return res.status(201).json(session)
    }
  } catch (e) {
    console.warn('[Session] Mongo create failed, falling back to local store:', e.message)
  }

  const session = localCreateSession(req.body)
  req.io?.emit('session:new', session)
  res.status(201).json(session)
}

const updateSession = async (req, res) => {
  const { id } = req.params
  try {
    if (getIsMongoConnected()) {
      const updated = await Session.findByIdAndUpdate(id, req.body, { new: true })
      if (updated) {
        req.io?.emit('session:updated', updated)
        return res.json(updated)
      }
    }
  } catch (e) {
    console.warn('[Session] Mongo update failed, falling back to local store:', e.message)
  }

  const updated = localUpdateSession(id, req.body)
  if (updated) {
    req.io?.emit('session:updated', updated)
    return res.json(updated)
  }

  res.status(404).json({ message: 'Session not found' })
}

const deleteSession = async (req, res) => {
  const { id } = req.params
  try {
    if (getIsMongoConnected()) {
      const deleted = await Session.findByIdAndDelete(id)
      if (deleted) {
        req.io?.emit('session:deleted', { id })
        return res.json({ ok: true, id })
      }
    }
  } catch (e) {
    console.warn('[Session] Mongo delete failed, falling back to local store:', e.message)
  }

  const deleted = localDeleteSession(id)
  if (deleted) {
    req.io?.emit('session:deleted', { id })
    return res.json({ ok: true, id })
  }

  res.status(404).json({ message: 'Session not found' })
}

const clearAllSessions = async (req, res) => {
  try {
    if (getIsMongoConnected()) {
      await Session.deleteMany({})
    }
  } catch (e) {
    console.warn('[Session] Mongo clear failed, falling back to local store:', e.message)
  }

  localClearSessions()
  req.io?.emit('sessions:cleared', { ok: true })
  res.json({ ok: true, message: 'All sessions cleared' })
}

module.exports = { listSessions, createSession, updateSession, deleteSession, clearAllSessions }
