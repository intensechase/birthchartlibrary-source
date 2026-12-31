import type { NextApiRequest, NextApiResponse } from 'next'
import crypto from 'crypto'
import * as Sentry from '@sentry/nextjs'
const uuidv4 = () => crypto.randomUUID()
import { hashPassword, createToken, setAuthCookie, validatePassword, generateToken } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'
import { sendWelcomeEmail, sendEmailVerification } from '@/lib/emails'
import { rateLimit } from '@/lib/rate-limit'
import { verifyTurnstile } from '@/lib/turnstile'
import { apiHandler } from '@/lib/apiHandler'
import { env } from '@/lib/env'
import { CONFIG } from '@/lib/config'
import { isBareEmail } from '@/lib/validate'
import { logAuthEvent } from '@/lib/audit'
import { checkChartFields, saveChart, type ChartFields } from '@/lib/save-chart'

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email, password, turnstileToken } = req.body
  const short = (v: unknown) => (typeof v === 'string' && v ? v.slice(0, 100) : null)
  const signup_source = short(req.body.signup_source), signup_ref = short(req.body.signup_ref)
  // Optional: the chart the reader just made, saved in the same step so they
  // land on it signed in (no second screen, no second captcha).
  const chart: ChartFields | null = req.body.chart && typeof req.body.chart === 'object' ? req.body.chart : null
  if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password required' })
  }

  const normalized = email.toLowerCase().trim()
  if (!isBareEmail(normalized)) return res.status(400).json({ error: 'Please enter a valid email address.' })

  if (!await rateLimit(`signup:${normalized}`, CONFIG.RATE_LIMIT_SENSITIVE_MAX, CONFIG.RATE_LIMIT_AUTH_WINDOW_MS)) {
    return res.status(429).json({ error: 'Too many signup attempts. Please wait before trying again.' })
  }

  if (chart) {
    const fieldError = checkChartFields(chart)
    if (fieldError) return res.status(400).json({ error: fieldError })
  }

  // Always required: the sign up page always sends one, so only scripts that
  // skip the page are turned away (it used to be checked only when present).
  if (!turnstileToken || typeof turnstileToken !== 'string') {
    return res.status(400).json({ error: 'Please complete the security check.' })
  }
  const captchaOk = await verifyTurnstile(turnstileToken)
  if (!captchaOk) return res.status(403).json({ error: 'Captcha verification failed. Please try again.' })

  const passwordError = validatePassword(password)
  if (passwordError) return res.status(400).json({ error: passwordError })

  const existing = await queryOne<{ id: string }>('SELECT id FROM profiles WHERE email = $1', [normalized])
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' })

  const id = uuidv4()
  const password_hash = await hashPassword(password)
  const { token: verificationToken, tokenHash: verificationHash, expires: verificationExpires } =
    generateToken(CONFIG.EMAIL_CHANGE_TOKEN_EXPIRY_MS)

  const { id: userId } = (await queryOne<{ id: string }>(
    `INSERT INTO profiles (id, email, password_hash, email_verified, email_verification_token, email_verification_expires, signup_source, signup_ref, created_at)
     VALUES ($1, $2, $3, false, $4, $5, $6, $7, NOW()) RETURNING id`,
    [id, normalized, password_hash, verificationHash, verificationExpires.toISOString(), signup_source || 'direct', signup_ref || null]
  ))!

  const authToken = createToken({ id: userId, email: normalized })
  setAuthCookie(res, authToken)

  await logAuthEvent({ type: 'signup', req, userId, email: normalized, metadata: { signup_source: signup_source || 'direct', signup_ref: signup_ref || null } })

  // Best-effort emails — don't block signup, but surface failures to Sentry.
  // User is already logged in and can resend verification from their account.
  const verifyUrl = `${env.appUrl}/verify-email?token=${verificationToken}`
  sendEmailVerification(normalized, verifyUrl).catch(err => {
    console.error('Verification email failed:', err)
    Sentry.captureException(err, { tags: { email: 'verification', user_id: userId } })
  })

  // The account exists either way; if the chart fails to save, the client
  // falls back to the save screen with the chart still held in the browser.
  let chartId: string | null = null
  if (chart) {
    try {
      chartId = await saveChart({ id: userId, email: normalized }, chart)
    } catch (err) {
      Sentry.captureException(err, { tags: { step: 'signup-chart', user_id: userId } })
    }
  }

  // The welcome email says "next step: your birth chart". Someone who signed up with a chart
  // already gets the "Your chart is ready" email from saveChart, so they skip it (12/20).
  if (!chartId) sendWelcomeEmail(normalized).catch(err => {
    console.error('Welcome email failed:', err)
    Sentry.captureException(err, { tags: { email: 'welcome', user_id: userId } })
  })

  return res.status(201).json({ user: { id: userId, email: normalized }, chartId })
})
