// SERVER ONLY. Is this really a search engine? The name in a request can be typed by anyone, and search engines skip the
// per-visitor limit on library charts, so the address has to prove it (security check 12/30): its DNS name must belong to that
// search engine, and that name must lead back to the same address. This is the check Google and Bing both describe.
// DuckDuckGo publishes no such names, so its crawler is counted like a visitor.
import { promises as dns } from 'dns'
import type { NextApiRequest } from 'next'
import { getFullIp } from '@/lib/request'

const OWNERS: [RegExp, RegExp][] = [
  [/bingbot/i, /\.search\.msn\.com$/],
  [/googlebot/i, /\.(googlebot|google)\.com$/],
  [/applebot/i, /\.applebot\.apple\.com$/],
  [/yandexbot/i, /\.yandex\.(com|ru|net)$/],
  [/baiduspider/i, /\.baidu\.(com|jp)$/],
  [/slurp/i, /\.crawl\.yahoo\.net$/],
]
const WAIT_MS = 1500, KEEP_MS = 24 * 60 * 60 * 1000, RETRY_MS = 5 * 60 * 1000, MAX = 5000
const seen = new Map<string, { until: number; real: Promise<boolean> }>()

async function check(ip: string, owner: RegExp): Promise<boolean> {
  for (const name of await dns.reverse(ip)) {
    if (owner.test(name.toLowerCase()) && (await dns.lookup(name, { all: true })).some(a => a.address === ip)) return true
  }
  return false
}

export async function isRealCrawler(req: Pick<NextApiRequest, 'headers'>): Promise<boolean> {
  const owner = OWNERS.find(([name]) => name.test(req.headers['user-agent'] ?? ''))?.[1]
  if (!owner) return false
  const ip = getFullIp(req), key = `${owner.source} ${ip}`
  const hit = seen.get(key)
  if (hit && hit.until > Date.now()) return hit.real
  let timer: ReturnType<typeof setTimeout> | undefined
  const entry = { until: Date.now() + KEEP_MS, real: Promise.resolve(false) }
  entry.real = Promise.race([check(ip, owner), new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error('dns too slow')), WAIT_MS) })])
    .catch(() => { entry.until = Date.now() + RETRY_MS; return false }) // no name, or DNS is down: a visitor for now, asked again soon
    .finally(() => clearTimeout(timer))
  if (seen.size >= MAX) seen.delete(seen.keys().next().value as string)
  seen.set(key, entry)
  return entry.real
}
