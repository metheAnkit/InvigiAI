const Alert = require('../models/Alert')
const { getIsMongoConnected, getAlerts, createAlert: localCreateAlert, clearAlerts: localClearAlerts } = require('../config/localStore')

const listAlerts = async (_req, res) => {
  try {
    if (getIsMongoConnected()) {
      const alerts = await Alert.find().sort({ createdAt: -1 }).limit(100)
      return res.json(alerts)
    }
  } catch (e) {
    console.warn('[Alert] Mongo query failed, falling back to local store:', e.message)
  }

  const alerts = getAlerts()
  res.json(alerts)
}

const createAlert = async (req, res) => {
  try {
    if (getIsMongoConnected()) {
      const alert = await Alert.create(req.body)
      req.io?.emit('alert:new', alert)
      return res.status(201).json(alert)
    }
  } catch (e) {
    console.warn('[Alert] Mongo create failed, falling back to local store:', e.message)
  }

  const alert = localCreateAlert(req.body)
  req.io?.emit('alert:new', alert)
  res.status(201).json(alert)
}

const clearAllAlerts = async (req, res) => {
  try {
    if (getIsMongoConnected()) {
      await Alert.deleteMany({})
    }
  } catch (_) {}

  localClearAlerts()
  req.io?.emit('alerts:cleared')
  res.json({ ok: true, message: 'All alerts cleared' })
}

module.exports = { listAlerts, createAlert, clearAllAlerts }
