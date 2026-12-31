import type { NextApiRequest, NextApiResponse } from 'next'
import { apiHandler } from '@/lib/apiHandler'
import { CONTACT_MAX, CONTACT_TOPICS } from '@/lib/contact-topics'
import { sendContactMessage } from '@/lib/emails'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request'
import { isBareEmail } from '@/lib/validate'

const HOUR = 60 * 60 * 1000
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const body = req.body && typeof req.body === 'object' ? req.body : {}

  // A box people can't see. Only a script fills it in, and it's told all went well.
  if (text(body.website)) return res.status(200).json({ ok: true })

  const name = text(body.name), email = text(body.email).toLowerCase(), message = text(body.message)
  if (!name || name.length > 100) return res.status(400).json({ error: 'Please enter your name (100 characters at most).' })
  if (!isBareEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' })
  if (!message) return res.status(400).json({ error: 'Please write a message.' })
  if (message.length > CONTACT_MAX) return res.status(400).json({ error: `Please keep your message under ${CONTACT_MAX.toLocaleString('en-US')} characters.` })
  const topic = CONTACT_TOPICS.find(t => t === body.topic) ?? 'General question'

  // Five an hour from one visitor, and 40 from everyone, so a flood can't use up the emails that sign-ins and resets need.
  if (!await rateLimit(`contact:${getClientIp(req)}`, 5, HOUR) || !await rateLimit('contact:all', 40, HOUR)) {
    return res.status(429).json({ error: 'Too many messages right now. Please try again in an hour.' })
  }
  if (!await sendContactMessage({ name, email, topic, message })) return res.status(502).json({ error: 'Your message didn’t go through.' })
  return res.status(200).json({ ok: true })
})
