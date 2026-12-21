import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'

export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  const token = req.query.token as string
  // A person clicking a bad or old link gets the site's page, not a bare line of text;
  // mail apps (one-click POST) still get the status code.
  const bad = (code: number, msg: string) => req.method === 'GET' ? res.redirect(302, '/unsubscribed?link=bad') : res.status(code).send(msg)

  if (!token || typeof token !== 'string' || token.length > 64) {
    return bad(400, 'Invalid unsubscribe link.')
  }

  const row = await queryOne<{ email: string; unsubscribed_at: string | null }>(
    'SELECT email, unsubscribed_at FROM guest_subscribers WHERE unsubscribe_token = $1',
    [token]
  )

  if (!row) {
    return bad(404, 'Unsubscribe link not found.')
  }

  if (!row.unsubscribed_at) {
    await queryOne(
      'UPDATE guest_subscribers SET unsubscribed_at = now() WHERE unsubscribe_token = $1',
      [token]
    )
  }

  res.redirect(302, '/unsubscribed')
})
