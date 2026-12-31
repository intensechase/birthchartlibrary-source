import type { NextApiRequest, NextApiResponse } from 'next'
import { getUser, generateToken, verifyPassword } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'
import { sendEmailChangeVerification } from '@/lib/emails'
import { env } from '@/lib/env'
import { rateLimit } from '@/lib/rate-limit'
import { apiHandler } from '@/lib/apiHandler'
import { CONFIG } from '@/lib/config'
import { logAuthEvent } from '@/lib/audit'
import { isBareEmail } from '@/lib/validate'

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const user = await getUser({ req, res })
  if (!user) return res.status(401).json({ error: 'Unauthorized' })

  const { email, password } = req.body
  if (!email || typeof email !== 'string') return res.status(400).json({ error: 'Email required' })

  const normalized = email.toLowerCase().trim()
  if (normalized === user.email) return res.status(400).json({ error: 'That is already your email address.' })

  if (!isBareEmail(normalized)) return res.status(400).json({ error: 'Please enter a valid email address.' })

  // The password too (security check 12/30): whoever holds the email can reset the password, so without this a borrowed phone or a
  // computer left signed in was enough to take the account for good.
  if (!password || typeof password !== 'string') return res.status(400).json({ error: 'Enter your password to change your email.' })
  const tooMany = { error: 'Too many requests. Please wait before trying again.' }
  if (!await rateLimit(`email-change-pw:${user.id}`, CONFIG.RATE_LIMIT_AUTH_MAX, CONFIG.RATE_LIMIT_AUTH_WINDOW_MS)) return res.status(429).json(tooMany)
  const row = await queryOne<{ password_hash: string | null }>('SELECT password_hash FROM profiles WHERE id = $1', [user.id])
  if (!row?.password_hash || !await verifyPassword(password, row.password_hash)) return res.status(403).json({ error: 'That password is not right.' })
  if (!await rateLimit(`email-change:${user.id}`, CONFIG.RATE_LIMIT_SENSITIVE_MAX, CONFIG.RATE_LIMIT_AUTH_WINDOW_MS)) return res.status(429).json(tooMany)

  const existing = await queryOne<{ id: string }>(
    'SELECT id FROM profiles WHERE email = $1 AND id != $2',
    [normalized, user.id]
  )
  if (existing) return res.status(409).json({ error: 'Email already in use' })

  const { token, tokenHash, expires } = generateToken(CONFIG.EMAIL_CHANGE_TOKEN_EXPIRY_MS)

  await query(
    'UPDATE profiles SET pending_email = $1, email_change_token = $2, email_change_expires = $3 WHERE id = $4',
    [normalized, tokenHash, expires.toISOString(), user.id]
  )

  const verifyUrl = `${env.appUrl}/api/auth/verify-email-change?token=${token}`
  await sendEmailChangeVerification(normalized, verifyUrl)

  await logAuthEvent({ type: 'email_change_requested', req, userId: user.id, email: user.email, metadata: { new_email: normalized } })

  return res.status(200).json({ success: true, message: 'Check your new email address for a confirmation link.' })
})
