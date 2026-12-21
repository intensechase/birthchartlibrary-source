import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'

// Guest daily-horoscope unsubscribe (token in guest_subscribers).
// POST unsubscribes: both the one-click POST mail apps send from the List-Unsubscribe
// header (RFC 8058, no Origin header, so no apiHandler, same as api/email-off.ts) and
// the button on /unsubscribed. A GET only goes to that page, so link scanners that open
// every link in an email never unsubscribe anyone.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.query.token ?? req.body?.token
  const isGet = req.method === 'GET'
  const bad = (code: number, msg: string) => isGet ? res.redirect(302, '/unsubscribed?link=bad') : res.status(code).send(msg)

  if (!token || typeof token !== 'string' || token.length > 64) return bad(400, 'Invalid unsubscribe link.')
  if (!isGet && req.method !== 'POST') return res.status(405).send('Method not allowed')

  try {
    const row = await queryOne<{ email: string }>('SELECT email FROM guest_subscribers WHERE unsubscribe_token = $1', [token])
    if (!row) return bad(404, 'Unsubscribe link not found.')
    if (isGet) return res.redirect(302, `/unsubscribed?token=${encodeURIComponent(token)}`)
    await queryOne('UPDATE guest_subscribers SET unsubscribed_at = now() WHERE unsubscribe_token = $1 AND unsubscribed_at IS NULL', [token])
    return res.status(200).send('Unsubscribed.')
  } catch {
    return isGet ? res.redirect(302, '/unsubscribed?link=bad') : res.status(500).send('Something went wrong.')
  }
}
