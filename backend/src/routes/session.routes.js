const express = require('express')
const { optionalAuth } = require('../middleware/auth.middleware')
const {
  createSession,
  listSessions,
  updateSession,
  deleteSession,
  clearAllSessions
} = require('../controllers/session.controller')

const router = express.Router()

router.get('/', optionalAuth, listSessions)
router.post('/', optionalAuth, createSession)
router.delete('/', optionalAuth, clearAllSessions)
router.patch('/:id', optionalAuth, updateSession)
router.put('/:id', optionalAuth, updateSession)
router.delete('/:id', optionalAuth, deleteSession)

module.exports = router
