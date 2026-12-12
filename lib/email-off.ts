// One click "stop the daily horoscope" for account holders, without a new
// table column: the link carries the profile id and an HMAC of it. Only the
// server can make a valid pair, and all the pair can do is turn the email off.
// (Guest subscribers have their own token in guest_subscribers; the email course
// has one in course_subscribers.)

import { createHmac, timingSafeEqual } from 'crypto'
import { env } from './env'

function sig(userId: string): string {
  return createHmac('sha256', env.jwtSecret).update(`daily-email-off:${userId}`).digest('base64url').slice(0, 32)
}

export function emailOffLinks(userId: string) {
  const base = env.appUrl.replace(/\/$/, '')
  const q = `u=${encodeURIComponent(userId)}&s=${sig(userId)}`
  return { page: `${base}/email-off?${q}`, api: `${base}/api/email-off?${q}` }
}

export function checkEmailOff(userId: string, s: string): boolean {
  const want = Buffer.from(sig(userId))
  const got = Buffer.from(s)
  return got.length === want.length && timingSafeEqual(got, want)
}
