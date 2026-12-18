const nodemailer = require('nodemailer')

const getSmtpConfig = () => {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  if (!host || !user || !pass) {
    return null
  }

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user, pass }
  }
}

const buildResetEmail = ({ name, resetUrl }) => ({
  subject: 'InvigiAI — Password Reset Request',
  text: [
    `Hi ${name || 'User'},`,
    '',
    'We received a request to reset your InvigiAI account password.',
    `Open this link within 15 minutes to set a new password: ${resetUrl}`,
    '',
    'If you did not request this, you can safely ignore this email.'
  ].join('\n'),
  html: `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #0284c7;">InvigiAI Password Reset</h2>
      <p>Hi ${name || 'User'},</p>
      <p>We received a request to reset your InvigiAI account password. Click the button below within <strong>15 minutes</strong> to choose a new password:</p>
      <p style="margin: 24px 0;">
        <a href="${resetUrl}" style="background-color: #0284c7; color: #ffffff; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: 600; display: inline-block;">
          Reset Password
        </a>
      </p>
      <p style="font-size: 13px; color: #475569;">Or copy and paste this link into your browser:<br />${resetUrl}</p>
      <p style="font-size: 12px; color: #64748b;">If you did not request a password reset, please ignore this email.</p>
    </div>
  `
})

const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  const mailContent = buildResetEmail({ name, resetUrl })
  const smtpConfig = getSmtpConfig()
  const fromAddress = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@invigiai.local'

  if (smtpConfig) {
    const transporter = nodemailer.createTransport(smtpConfig)
    await transporter.sendMail({
      from: `"InvigiAI Security" <${fromAddress}>`,
      to,
      ...mailContent
    })
    return { deliveryMode: 'smtp', previewUrl: null }
  }

  // Fallback when SMTP env vars are not configured: try Ethereal test inbox, otherwise console log
  try {
    const testAccount = await nodemailer.createTestAccount()
    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    })
    const info = await transporter.sendMail({
      from: '"InvigiAI Security" <no-reply@invigiai.local>',
      to,
      ...mailContent
    })
    const previewUrl = nodemailer.getTestMessageUrl(info) || null
    console.log(`[EmailService] Password reset email preview for ${to}: ${previewUrl}`)
    console.log(`[EmailService] Direct reset link for ${to}: ${resetUrl}`)
    return { deliveryMode: 'ethereal', previewUrl }
  } catch (err) {
    console.log(`[EmailService] SMTP not configured (${err.message}). Direct reset link for ${to}: ${resetUrl}`)
    return { deliveryMode: 'local', previewUrl: null }
  }
}

module.exports = { sendPasswordResetEmail }
