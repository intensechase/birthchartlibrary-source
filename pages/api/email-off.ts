import type { NextApiRequest, NextApiResponse } from 'next'
import { queryOne } from '@/lib/db'
import { isValidId } from '@/lib/validate'
import { checkEmailOff } from '@/lib/email-off'

// Turn off the account daily horoscope email (lib/email-off.ts). POST is the one
// click unsubscribe mail apps send from the List-Unsubscribe header (RFC 8058,
// no Origin header, so no apiHandler). A GET goes to the page with a button, so
// link scanners never turn anyone's email off.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const u = req.query.u ?? req.body?.u
  const s = req.query.s ?? req.body?.s
  if (!isValidId(u) || typeof s !== 'string' || !checkEmailOff(u, s)) {
    if (req.method === 'GET') return res.redirect(302, '/email-off')  // the page explains a bad link
    return res.status(400).send('This link is not valid.')
  }
  if (req.method === 'GET') return res.redirect(302, `/email-off?u=${encodeURIComponent(u)}&s=${encodeURIComponent(s)}`)
  if (req.method !== 'POST') return res.status(405).send('Method not allowed')

  try {
    await queryOne('UPDATE profiles SET daily_email = false WHERE id = $1', [u])
  } catch (err) {
    console.error('email-off:', err)
    return res.status(500).json({ error: 'Something went wrong. Please try again.' })
  }
  return res.status(200).json({ ok: true })
}
