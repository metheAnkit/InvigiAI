require('dotenv').config()
const http = require('http')
const express = require('express')
const cors = require('cors')
const connectDB = require('./config/db')
const createSocketServer = require('./sockets/socketHandler')
const authRoutes = require('./routes/auth.routes')
const sessionRoutes = require('./routes/session.routes')
const alertRoutes = require('./routes/alert.routes')

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(url => url.trim().replace(/\/$/, ''))
  .concat(['http://localhost:3000', 'http://127.0.0.1:3000'])
  .filter(Boolean)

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

const startServer = async () => {
  await connectDB()

  const app = express()
  const server = http.createServer(app)
  const io = createSocketServer(server)

  app.use(cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true)
      }

      return callback(new Error('Not allowed by CORS'))
    },
    credentials: true
  }))
  app.use(express.json())
  app.use((req, _res, next) => {
    req.io = io
    next()
  })

  app.get('/', (_req, res) =>
    res.json({ ok: true, service: 'InvigiAI Backend API', health: '/health' })
  )
  app.get('/health', (_req, res) => res.json({ ok: true }))
  app.use('/api/auth', authRoutes)
  app.use('/api/sessions', sessionRoutes)
  app.use('/api/alerts', alertRoutes)

  const port = process.env.PORT || 5000
  server.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`)
  })
}

startServer().catch(error => {
  console.error(error)
  process.exit(1)
})
