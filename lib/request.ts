import type { NextApiRequest } from 'next'

// cf-connecting-ip is set exclusively by Cloudflare's edge — it strips any
// client-supplied value for this header before forwarding to origin, so it
// can't be spoofed the way x-forwarded-for can. x-forwarded-for is
// attacker-controllable end-to-end (a client can send an arbitrary chain,
// and naively taking the leftmost entry trusts whatever the client claimed
// rather than a value any proxy actually verified), which meant every
// IP-keyed rate limit in the app — password reset, login, guest chart
// calculation, celebrity requests — could be bypassed by sending a
// different fake X-Forwarded-For value on every request. Falls back to
// x-forwarded-for only for local/non-Cloudflare traffic (e.g. health
// checks hitting the container directly).
export function getFullIp(req: Pick<NextApiRequest, 'headers'>): string {
  const cfIp = req.headers['cf-connecting-ip']
  if (typeof cfIp === 'string' && cfIp) return cfIp
  return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'unknown'
}

// What every limit counts by. One home or server on IPv6 holds a whole /64 (2^64 addresses), so counting full addresses would
// let one visitor start fresh on every request: IPv6 is counted by its first four groups (security check 12/30).
export function limitKeyOf(ip: string): string {
  const v4 = /^(?:0{0,4}:){2,5}ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)
  if (v4) return v4[1]
  if (!ip.includes(':')) return ip
  const [head, tail] = ip.toLowerCase().split('%')[0].split('::')
  const left = head ? head.split(':') : [], right = tail ? tail.split(':') : []
  const all = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return all.slice(0, 4).map(g => g.replace(/^0+(?=.)/, '')).join(':') + '::/64'
}

/** The visitor, for limits. For the sign-in log and DNS checks use getFullIp. */
export const getClientIp = (req: Pick<NextApiRequest, 'headers'>): string => limitKeyOf(getFullIp(req))
