const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')
const {
  forgotPassword,
  login,
  me,
  register,
  resetPassword,
  updateMe
} = require('../controllers/auth.controller')

const router = express.Router()

router.post('/register', register)
router.post('/login', login)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)
router.get('/me', authMiddleware, me)
router.put('/me', authMiddleware, updateMe)

module.exports = router
