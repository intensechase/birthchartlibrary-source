import type { NextApiRequest, NextApiResponse } from 'next'
import { verifyPassword, createToken, setAuthCookie } from '@/lib/auth'
import { queryOne } from '@/lib/db'
import { markIfOwn } from '@/lib/own-visits'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { verifyTurnstile } from '@/lib/turnstile'
import { apiHandler } from '@/lib/apiHandler'
import { CONFIG } from '@/lib/config'
import { logAuthEvent } from '@/lib/audit'

const NO_ACCOUNT_HASH = '$2b$12$' + 'C6UzMDM.H6dfI/f/IKcEeO' + 'x'.repeat(31) // matches no password

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email, password, turnstileToken } = req.body
  if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password required' })
  }

  const normalized = email.toLowerCase().trim()
  if (normalized.length > 254) return res.status(401).json({ error: 'Invalid login credentials' })

  // Per visitor and address, so a stranger's wrong guesses can't lock the owner of an account out; per visitor, so one visitor can't
  // try one password on many accounts; and per address, for guesses that come from many places at once.
  const ip = getClientIp(req), hour = CONFIG.RATE_LIMIT_AUTH_WINDOW_MS
  if (!await rateLimit(`login:${normalized}:${ip}`, CONFIG.RATE_LIMIT_AUTH_MAX, hour)
    || !await rateLimit(`login-ip:${ip}`, 50, hour) || !await rateLimit(`login-all:${normalized}`, 100, hour)) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait before trying again.' })
  }

  if (turnstileToken) {
    const captchaOk = await verifyTurnstile(turnstileToken as string)
    if (!captchaOk) return res.status(403).json({ error: 'Captcha verification failed. Please try again.' })
  }

  const user = await queryOne<{ id: string; email: string; password_hash: string | null }>(
    'SELECT id, email, password_hash FROM profiles WHERE email = $1',
    [normalized]
  )

  if (!user || !user.password_hash) {
    await verifyPassword(password, NO_ACCOUNT_HASH) // the same wait as a wrong password, so the time taken doesn't say who has an account
    await logAuthEvent({ type: 'login_failure', req, email: normalized, metadata: { reason: 'no_user_or_password' } })
    return res.status(401).json({ error: 'Invalid login credentials' })
  }

  const valid = await verifyPassword(password, user.password_hash)
  if (!valid) {
    await logAuthEvent({ type: 'login_failure', req, userId: user.id, email: normalized, metadata: { reason: 'bad_password' } })
    return res.status(401).json({ error: 'Invalid login credentials' })
  }

  const token = createToken({ id: user.id, email: user.email })
  setAuthCookie(res, token)
  await markIfOwn(res, user.id) // the owner's browsers stay out of the visitor counts

  await logAuthEvent({ type: 'login_success', req, userId: user.id, email: user.email })

  return res.status(200).json({ user: { id: user.id, email: user.email } })
})
