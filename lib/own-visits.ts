// SERVER ONLY. Visits our counts leave out (owner 12/30): the owner, and accounts marked profiles.uncounted (migration 0029).
// Signing in once marks that browser, so its later visits stay out too, signed in or not. Google Analytics reads the same
// mark (components/Analytics.tsx), and ?internal=on sets it on a device that never signs in; ?internal=off clears it.
import type { NextApiRequest, NextApiResponse } from 'next'
import { serialize } from 'cookie'
import { getUser } from '@/lib/auth'
import { queryOne } from '@/lib/db'

export const OWN_COOKIE = 'bcl_uncounted'

// 400 days is the longest a browser allows. Set again on every counted action, so it lasts as long as the browser is used.
function mark(res: NextApiResponse) {
  const was = res.getHeader('Set-Cookie') ?? []
  res.setHeader('Set-Cookie', [...(Array.isArray(was) ? was : [String(was)]),
    serialize(OWN_COOKIE, '1', { secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 400 * 24 * 60 * 60 })])
}

/** Marks the browser when this account is not to be counted. Never throws: signing in must work whatever happens here. */
export async function markIfOwn(res: NextApiResponse, userId: string): Promise<boolean> {
  const row = await queryOne<{ own: boolean }>('SELECT (coalesce(is_admin, false) OR uncounted) AS own FROM profiles WHERE id = $1', [userId]).catch(() => null)
  if (row?.own) mark(res)
  return !!row?.own
}

export async function isOwnVisit(req: NextApiRequest, res: NextApiResponse): Promise<boolean> {
  if (req.cookies?.[OWN_COOKIE] === '1') { mark(res); return true }
  const user = await getUser({ req, res })
  return user ? await markIfOwn(res, user.id) || user.is_admin : false
}
