const express = require('express')
const { optionalAuth } = require('../middleware/auth.middleware')
const { createAlert, listAlerts, clearAllAlerts } = require('../controllers/alert.controller')

const router = express.Router()

router.get('/', optionalAuth, listAlerts)
router.post('/', optionalAuth, createAlert)
router.delete('/', optionalAuth, clearAllAlerts)

module.exports = router
