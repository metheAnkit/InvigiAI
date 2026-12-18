const mongoose = require('mongoose')

const alertSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
    title: { type: String, required: true },
    severity: { type: String, enum: ['critical', 'warning', 'resolved'], default: 'warning' },
    confidence: { type: Number, default: 0 },
    evidenceUrl: { type: String, default: '' },
    resolved: { type: Boolean, default: false }
  },
  { timestamps: true }
)

module.exports = mongoose.model('Alert', alertSchema)
