const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const { z } = require('zod')
const User = require('../models/User')
const { sendPasswordResetEmail } = require('../services/emailService')
const {
  getIsMongoConnected,
  readData,
  findUserById,
  findUserByQuery,
  userExists,
  createUser,
  updateUser
} = require('../config/localStore')

// Helper: Normalize Indian phone numbers to '+91 XXXXX XXXXX'
const normalizeIndianPhone = phone => {
  if (!phone) return ''
  let cleaned = phone.toString().replace(/[\s\-()]/g, '').trim()
  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.slice(3)
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.slice(2)
  }
  if (/^[6789]\d{9}$/.test(cleaned)) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`
  }
  return phone.trim()
}

// Regex for UID: 'INV-' followed by exactly three digits (e.g. INV-001)
const uidPattern = /^INV-\d{3}$/i

const registerSchema = z.object({
  uniqueId: z
    .string()
    .trim()
    .regex(uidPattern, "UID must be in the format 'INV-XXX' (e.g. INV-001) with 3 digits following 'INV-'"),
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().email('Invalid email address'),
  phoneNumber: z
    .string()
    .trim()
    .min(10, 'Please enter a valid 10-digit Indian phone number'),
  password: z.string().min(6, 'Password must be at least 6 characters')
})

const loginSchema = z.object({
  uniqueId: z.string().trim().min(1, 'UID is required'),
  phoneNumber: z.string().trim().min(5, 'Phone number is required'),
  password: z.string().min(6, 'Password is required')
})

const normalizeUserInput = data => ({
  uniqueId: data.uniqueId.trim().toUpperCase(),
  name: data.name.trim(),
  email: data.email.trim().toLowerCase(),
  phoneNumber: normalizeIndianPhone(data.phoneNumber),
  password: data.password
})

const serializeUser = user => ({
  id: user._id || user.id,
  uniqueId: user.uniqueId,
  name: user.name,
  email: user.email,
  phoneNumber: user.phoneNumber
})

const getDuplicateMessage = async ({ uniqueId, email, phoneNumber, excludeUserId }) => {
  if (getIsMongoConnected()) {
    try {
      if (await User.exists({ uniqueId, _id: { $ne: excludeUserId } })) {
        return 'This UID already exists'
      }

      if (await User.exists({ email, _id: { $ne: excludeUserId } })) {
        return 'This email already exists'
      }

      if (await User.exists({ phoneNumber, _id: { $ne: excludeUserId } })) {
        return 'This mobile number already exists'
      }

      return null
    } catch (_) {}
  }

  const data = readData()
  const existsUid = data.users.find(
    u => u.uniqueId?.toUpperCase() === uniqueId.toUpperCase() && u._id !== excludeUserId && u.id !== excludeUserId
  )
  if (existsUid) return 'This UID already exists'

  const existsEmail = data.users.find(
    u => u.email?.toLowerCase() === email.toLowerCase() && u._id !== excludeUserId && u.id !== excludeUserId
  )
  if (existsEmail) return 'This email already exists'

  const existsPhone = data.users.find(
    u => u.phoneNumber === phoneNumber && u._id !== excludeUserId && u.id !== excludeUserId
  )
  if (existsPhone) return 'This mobile number already exists'

  return null
}

const getMongoDuplicateMessage = error => {
  if (error.code !== 11000) {
    return null
  }

  if (error.keyPattern?.uniqueId) {
    return 'This UID already exists'
  }

  if (error.keyPattern?.email) {
    return 'This email already exists'
  }

  if (error.keyPattern?.phoneNumber) {
    return 'This mobile number already exists'
  }

  return 'This account already exists'
}

const signToken = user =>
  jwt.sign(
    {
      id: user._id || user.id,
      uniqueId: user.uniqueId
    },
    process.env.JWT_SECRET || 'invigi_ai_jwt_secret_dev',
    { expiresIn: '8h' }
  )

const register = async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid registration data' })
  }

  const { uniqueId, name, email, phoneNumber, password } = normalizeUserInput(parsed.data)

  const duplicateMessage = await getDuplicateMessage({ uniqueId, email, phoneNumber })

  if (duplicateMessage) {
    return res.status(409).json({ message: duplicateMessage })
  }

  const passwordHash = await bcrypt.hash(password, 10)

  let user

  if (getIsMongoConnected()) {
    try {
      user = await User.create({ uniqueId, name, email, phoneNumber, password: passwordHash })
    } catch (error) {
      const duplicateError = getMongoDuplicateMessage(error)

      if (duplicateError) {
        return res.status(409).json({ message: duplicateError })
      }

      throw error
    }
  } else {
    user = createUser({ uniqueId, name, email, phoneNumber, password: passwordHash })
  }

  return res.status(201).json({
    token: signToken(user),
    user: serializeUser(user)
  })
}

const login = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid login data' })
  }

  const { uniqueId, phoneNumber, password } = parsed.data
  const uniqueIdUpper = uniqueId.trim().toUpperCase()
  const phoneNormalized = normalizeIndianPhone(phoneNumber)

  let user = null

  if (getIsMongoConnected()) {
    try {
      user = await User.findOne({
        uniqueId: uniqueIdUpper,
        $or: [{ phoneNumber: phoneNumber.trim() }, { phoneNumber: phoneNormalized }]
      })
    } catch (_) {}
  }

  if (!user) {
    const data = readData()
    user = data.users.find(
      u =>
        u.uniqueId?.toUpperCase() === uniqueIdUpper &&
        (u.phoneNumber === phoneNumber.trim() || u.phoneNumber === phoneNormalized)
    )
  }

  if (!user) {
    return res.status(404).json({ message: 'Account not found. Please verify your UID and Phone Number.' })
  }

  const validPassword = await bcrypt.compare(password, user.password)

  if (!validPassword) {
    return res.status(401).json({ message: 'Invalid credentials' })
  }

  return res.json({
    token: signToken(user),
    user: serializeUser(user)
  })
}

const me = async (req, res) => {
  let user = null

  if (getIsMongoConnected()) {
    try {
      user = await User.findById(req.user.id)
    } catch (_) {}
  }

  if (!user) {
    user = findUserById(req.user.id)
  }

  if (!user) {
    return res.status(404).json({ message: 'Account not found' })
  }

  return res.json({ user: serializeUser(user) })
}

const updateMe = async (req, res) => {
  const profileSchema = z.object({
    name: z.string().trim().min(1, 'Name is required'),
    email: z.string().trim().email('Invalid email address'),
    phoneNumber: z.string().trim().min(10, 'Please enter a valid 10-digit Indian phone number'),
    newPassword: z.string().min(6).optional().or(z.literal('')),
    confirmPassword: z.string().min(6).optional().or(z.literal(''))
  })

  const parsed = profileSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid settings data' })
  }

  const userId = req.user.id
  let user = null

  if (getIsMongoConnected()) {
    try {
      user = await User.findById(userId)
    } catch (_) {}
  }

  if (!user) {
    user = findUserById(userId)
  }

  if (!user) {
    return res.status(404).json({ message: 'Account not found' })
  }

  const name = parsed.data.name.trim()
  const email = parsed.data.email.trim().toLowerCase()
  const normalizedPhone = normalizeIndianPhone(parsed.data.phoneNumber)
  const wantsPasswordUpdate = Boolean(parsed.data.newPassword && parsed.data.newPassword.trim())

  // Check duplicate email & phone for other users
  if (getIsMongoConnected()) {
    try {
      const emailOwner = await User.findOne({ email, _id: { $ne: user._id } })
      if (emailOwner) {
        return res.status(409).json({ message: 'This email is already in use by another account' })
      }

      const phoneOwner = await User.findOne({ phoneNumber: normalizedPhone, _id: { $ne: user._id } })
      if (phoneOwner) {
        return res.status(409).json({ message: 'This phone number is already in use by another account' })
      }
    } catch (_) {}
  } else {
    const data = readData()
    const emailOwner = data.users.find(u => u.email === email && u._id !== userId && u.id !== userId)
    if (emailOwner) {
      return res.status(409).json({ message: 'This email is already in use by another account' })
    }

    const phoneOwner = data.users.find(u => u.phoneNumber === normalizedPhone && u._id !== userId && u.id !== userId)
    if (phoneOwner) {
      return res.status(409).json({ message: 'This phone number is already in use by another account' })
    }
  }

  let newHashedPassword = null
  if (wantsPasswordUpdate) {
    if (parsed.data.newPassword !== parsed.data.confirmPassword) {
      return res.status(400).json({ message: 'New Password and Confirm Password must match' })
    }
    newHashedPassword = await bcrypt.hash(parsed.data.newPassword, 10)
  }

  const updates = {
    name,
    email,
    phoneNumber: normalizedPhone,
    ...(newHashedPassword ? { password: newHashedPassword } : {})
  }

  if (getIsMongoConnected() && typeof user.save === 'function') {
    user.name = name
    user.email = email
    user.phoneNumber = normalizedPhone
    if (newHashedPassword) {
      user.password = newHashedPassword
    }
    await user.save()
  } else {
    user = updateUser(userId, updates)
  }

  return res.json({
    user: serializeUser(user),
    message: 'Profile updated successfully'
  })
}

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address')
})

const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Confirm password is required')
})

const resolveClientBaseUrl = req => {
  const origin = req.headers.origin
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin.replace(/\/$/, '')
  }
  return (process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '')
}

const forgotPassword = async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid email address' })
  }

  const email = parsed.data.email.trim().toLowerCase()
  let user = null

  if (getIsMongoConnected()) {
    try {
      user = await User.findOne({ email })
    } catch (_) {}
  }

  if (!user) {
    user = findUserByQuery({ email })
  }

  if (!user) {
    return res.status(404).json({ message: 'No account found with this email address.' })
  }

  const rawToken = crypto.randomBytes(32).toString('hex')
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex')
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000)

  if (getIsMongoConnected() && typeof user.save === 'function') {
    user.resetPasswordToken = hashedToken
    user.resetPasswordExpires = expiresAt
    await user.save()
  } else {
    updateUser(user._id || user.id, {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: expiresAt.toISOString()
    })
  }

  const resetUrl = `${resolveClientBaseUrl(req)}/reset-password?token=${rawToken}`
  const { deliveryMode, previewUrl } = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl
  })

  return res.json({
    message:
      deliveryMode === 'smtp'
        ? `Password reset link sent to ${user.email}. Please check your inbox.`
        : `Password reset link generated for ${user.email}.`,
    deliveryMode,
    ...(deliveryMode !== 'smtp' ? { resetLink: resetUrl, previewUrl } : {})
  })
}

const resetPassword = async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body)

  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid reset password request' })
  }

  const { token, newPassword, confirmPassword } = parsed.data

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: 'New Password and Confirm Password must match.' })
  }

  const hashedToken = crypto.createHash('sha256').update(token).digest('hex')
  let user = null

  if (getIsMongoConnected()) {
    try {
      user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() }
      })
    } catch (_) {}
  }

  if (!user) {
    const data = readData()
    user = data.users.find(
      u =>
        u.resetPasswordToken === hashedToken &&
        u.resetPasswordExpires &&
        new Date(u.resetPasswordExpires).getTime() > Date.now()
    )
  }

  if (!user) {
    return res.status(400).json({ message: 'Reset link is invalid or has expired. Please request a new one.' })
  }

  const passwordHash = await bcrypt.hash(newPassword, 10)

  if (getIsMongoConnected() && typeof user.save === 'function') {
    user.password = passwordHash
    user.resetPasswordToken = null
    user.resetPasswordExpires = null
    await user.save()
  } else {
    updateUser(user._id || user.id, {
      password: passwordHash,
      resetPasswordToken: null,
      resetPasswordExpires: null
    })
  }

  return res.json({ message: 'Password reset successfully. You can now log in with your new password.' })
}

module.exports = { register, login, me, updateMe, forgotPassword, resetPassword }
