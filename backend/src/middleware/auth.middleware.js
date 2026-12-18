const jwt = require('jsonwebtoken')

const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'invigi_ai_jwt_secret_dev')
    return next()
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' })
  }
}

const optionalAuth = (req, _res, next) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET || 'invigi_ai_jwt_secret_dev')
    } catch (_) {
      // ignore expired / invalid for read-only optional auth
    }
  }
  next()
}

module.exports = authMiddleware
module.exports.optionalAuth = optionalAuth
