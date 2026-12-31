// SERVER ONLY. Limits on opening charts without a written profile (owner 12/30/2026). The birth data is licensed: we may
// show one person at a time, never let the collection be copied. A real reader opens a handful.
import { rateLimit, rateLimitUsed } from '@/lib/rate-limit'
import { sendLibraryAlert } from '@/lib/emails'
import { getUser } from '@/lib/auth'

const MIN = 60 * 1000, DAY = 24 * 60 * MIN
// 12/30: 20 and 60 became 40 and 120 (owner), because the box lists make browsing easier.
export const PER_VISITOR = { short: 40, shortMs: 10 * MIN, day: 120 }

// At most one email a day for each kind, however long it goes on. Never sent from the owner's PC.
async function alertOnce(kind: 'visitor' | 'site' | 'crawler' | 'lists', limit: number) {
  if (!await rateLimit(`library-alert:${kind}`, 1, DAY)) return
  if (process.env.NODE_ENV === 'development') return console.warn(`[library] ${kind} limit reached (${limit})`)
  try { await sendLibraryAlert(kind, limit) } catch (err) { console.error('[library] alert email failed', err) }
}

// Search engines recheck the old addresses (Bing about 950 a day, 12/29). They get their own number, so they can never use up the
// readers' day or be turned away for opening too many. Who counts as one: lib/crawler.ts, which checks the address, not the name.
export const CRAWLERS_PER_DAY = 1500

/** The owner, signed in as the admin (owner 12/30). Read from the signed session, never from the "don't count me" cookie, which anyone could set. */
export const isOwner = async (ctx: Parameters<typeof getUser>[0]): Promise<boolean> => !!(await getUser(ctx).catch(() => null))?.is_admin

/** Before looking anyone up, so wrong guesses count too. False = this visitor has opened enough for now. `owner` is asked only at the limit. */
export async function visitorMayOpen(ip: string, owner: () => Promise<boolean> = async () => false): Promise<boolean> {
  if (!await rateLimit(`library-chart:${ip}`, PER_VISITOR.short, PER_VISITOR.shortMs)) return owner()
  if (await rateLimit(`library-chart-day:${ip}`, PER_VISITOR.day, DAY)) return true
  if (await owner()) return true
  await alertOnce('visitor', PER_VISITOR.day)
  return false
}

/** Searches that may also list library charts. Past it the search still works, with written profiles only. */
export const visitorMaySearch = async (ip: string) => await rateLimit(`library-search-day:${ip}`, 300, DAY) && siteMayList('search')

/** The box and birthday lists: ten people a page. A reader turns a few pages; 100 a day is 1,000 people. */
export const visitorMayBrowse = async (ip: string) => await rateLimit(`library-browse-day:${ip}`, PAGES_PER_VISITOR, DAY) && siteMayList('browse')

// Everyone together (security check 12/30). Without it, many addresses at once could collect every name, birth date and place in an
// afternoon, though no chart was opened. Typing asks at nearly every pause, so search gets more than browsing.
export const PAGES_PER_VISITOR = 100
export const SITE_LISTS = { search: 5000, browse: 1000 }
async function siteMayList(kind: 'search' | 'browse'): Promise<boolean> {
  if (await rateLimit(`library-${kind}-site`, SITE_LISTS[kind], DAY)) return true
  await alertOnce('lists', SITE_LISTS[kind])
  return false
}

/** Only for a chart that exists, so made-up names can't use up everyone's day. False = these charts rest for a while. */
export async function siteMayOpen(dailyLimit: number, crawler = false): Promise<boolean> {
  if (crawler) {
    if (await rateLimit('library-chart-crawlers', CRAWLERS_PER_DAY, DAY)) return true
    await alertOnce('crawler', CRAWLERS_PER_DAY)
    return false
  }
  if (await rateLimit('library-chart-site', dailyLimit, DAY)) return true
  await alertOnce('site', dailyLimit)
  return false
}

/** For /admin: library charts opened in the current day's count, readers and search engines apart. */
export const libraryOpenedToday = async () => ({ readers: await rateLimitUsed('library-chart-site'), crawlers: await rateLimitUsed('library-chart-crawlers') })
