const mongoose = require('mongoose')
const { setMongoConnected } = require('./localStore')

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/invigi_ai'
  const isAtlas = uri.startsWith('mongodb+srv://')
  const timeoutMs = isAtlas ? 10000 : 2500

  try {
    mongoose.set('strictQuery', false)
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: timeoutMs,
      connectTimeoutMS: timeoutMs
    })
    setMongoConnected(true)
    console.log('[DB] MongoDB connected successfully.')
  } catch (err) {
    setMongoConnected(false)
    console.warn(`[DB] MongoDB not reachable (${err.message}). Using local JSON store fallback.`)
  }
}

module.exports = connectDB
