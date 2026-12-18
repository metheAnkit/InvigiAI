const mongoose = require('mongoose')

const sessionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    status: { type: String, default: 'inactive' },
    startedAt: Date,
    endedAt: Date,
    metadata: { type: Object, default: {} }
  },
  { timestamps: true }
)

module.exports = mongoose.model('Session', sessionSchema)
