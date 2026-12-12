import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { tally } from '@/lib/tally'

// Stop the course emails. POST is the one click unsubscribe that mail apps send
// from the List-Unsubscribe header (RFC 8058): those requests carry no Origin,
// so this route does not use apiHandler's same-origin check. The token is the
// only key, and all it can do is stop emails. A GET (someone opening the header
// link) goes to the page with a button, so link scanners never unsubscribe anyone.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const raw = req.query.token ?? req.body?.token
  const token = typeof raw === 'string' ? raw : ''
  if (token.length < 20 || token.length > 64) return res.status(400).send('This link is not valid.')

  if (req.method === 'GET') return res.redirect(302, `/course?stop=${encodeURIComponent(token)}`)
  if (req.method !== 'POST') return res.status(405).send('Method not allowed')

  try {
    const row = await queryOne<{ id: string }>(
      'UPDATE course_subscribers SET unsubscribed_at = now() WHERE token = $1 AND unsubscribed_at IS NULL RETURNING id',
      [token],
    )
    if (row) await tally('course_stopped')
  } catch (err) {
    console.error('course unsubscribe:', err)
    return res.status(500).json({ error: 'Something went wrong. Please try again.' })
  }
  return res.status(200).json({ ok: true })
}
