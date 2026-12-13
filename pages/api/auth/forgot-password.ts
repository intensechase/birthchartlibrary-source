import type { NextApiRequest, NextApiResponse } from 'next'
import { generateToken } from '@/lib/auth'
import { query, queryOne } from '@/lib/db'
import { sendPasswordResetEmail, sendNoAccountEmail } from '@/lib/emails'
import { env } from '@/lib/env'
import { rateLimit } from '@/lib/rate-limit'
import { apiHandler } from '@/lib/apiHandler'
import { CONFIG } from '@/lib/config'
import { logAuthEvent } from '@/lib/audit'
import { getClientIp } from '@/lib/request'

const FORGOT_PER_IP = 10 // reset requests per visitor per hour, across all addresses

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email } = req.body
  if (!email || typeof email !== 'string') return res.status(400).json({ error: 'Email required' })

  const addr = email.trim().toLowerCase()
  // A bare address only, checked BEFORE the limits: "Name <x@y.com>" or "a@b.com,c@d.com" would otherwise get a
  // fresh per-address limit while the mail service still delivers to the real address inside (security review 12/13).
  if (addr.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(addr)) {
    return res.status(400).json({ error: 'Email required' })
  }
  // Per address AND per visitor: an unknown address now gets an email too, so one visitor must not be able to
  // send our mail to a long list of strangers.
  if (!await rateLimit(`forgot:${addr}`, CONFIG.RATE_LIMIT_SENSITIVE_MAX, CONFIG.RATE_LIMIT_AUTH_WINDOW_MS)
    || !await rateLimit(`forgot-ip:${getClientIp(req)}`, FORGOT_PER_IP, CONFIG.RATE_LIMIT_AUTH_WINDOW_MS)) {
    return res.status(429).json({ error: 'Too many requests. Please wait before trying again.' })
  }

  const user = await queryOne<{ id: string }>(
    'SELECT id FROM profiles WHERE email = $1',
    [addr]
  )

  // The response is the same either way (the screen never says whether an account exists). An address with no
  // account gets an email saying so, which only its owner reads (12/13: a reader waited on a reset that never came).
  if (!user) {
    const sent = await sendNoAccountEmail(addr, env.appUrl)
    await logAuthEvent({ type: 'password_reset_no_account', req, email: addr, metadata: { sent } })
    return res.status(200).json({ success: true })
  }

  const { token, tokenHash, expires } = generateToken(CONFIG.RESET_TOKEN_EXPIRY_MS)

  await query(
    'UPDATE profiles SET reset_token = $1, reset_token_expires = $2 WHERE id = $3',
    [tokenHash, expires.toISOString(), user.id]
  )

  const resetUrl = `${env.appUrl}/reset-password?token=${token}`
  const sent = await sendPasswordResetEmail(addr, resetUrl)

  await logAuthEvent({ type: 'password_reset_requested', req, userId: user.id, email: addr, metadata: { sent } })

  return res.status(200).json({ success: true })
})
