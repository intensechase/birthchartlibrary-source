import { recordingsAccepted } from '@/lib/cookie-choice'
import { isSignedIn } from '@/lib/kept-chart'

// Microsoft Clarity: recordings of how reading pages are used (owner 1/1/2027).
//
// Clarity's Strict masking hides text, but NOT drawings, screen reader labels or page titles (read in its source,
// 1/1/2027). A chart wheel gives away a birth date that way. So masking is only the second lock. The first is that
// nothing is recorded where a reader's own details can appear:
//   - only the pages listed here are recorded; a new page is left out until someone adds it
//   - never for anyone signed in, the owner's browsers, or anyone who hasn't tapped Accept
//   - we stop it before every page change and start it again only on a listed page. Left alone, it waits 250 ms after
//     a change and then saves whatever address it finds, which can be a private page after two quick clicks
//   - touching a birth date stops it until a full page load
//   - it saves the address a visit began on and the page before it, so it stays off when either one isn't listed
//     (a shared two-person reading has its private code in the address)
// Test with the real script: C:/Projects/_bcl-reference/clarity-check/check.cjs
export const CLARITY_ID = '102f5mv6xk9'

const PAGES = [
  /^\/$/,
  /^\/(start|blog|glossary|method|about|sky|zodiac-signs|moon-signs|rising-signs|compatibility|chinese-zodiac|celebrity-birth-charts|astrology-(planets|houses|aspects|interpretations))$/,
  /^\/(blog|learn|zodiac-signs|rising-signs|compatibility|chinese-zodiac|celebrity-birth-charts|interpretations|love|astrology-(planets|houses|aspects))\/./,
]

/** Takes a path or an address with ? and #. */
export function canRecord(url: string): boolean {
  const path = url.split(/[?#]/)[0].replace(/(.)\/$/, '$1')
  return PAGES.some(p => p.test(path))
}

/** Birth date and time boxes, and everything inside a part marked data-birth. Mark the whole part, never one control:
 *  its buttons, menus, and drawing set the birthday too (found 1/1/2027). */
export const BIRTH_FIELD = 'input[type="date"], input[type="time"], [data-birth], [data-birth] *'

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] }
type WithClarity = Window & { clarity?: Clarity }

let state: 'off' | 'on' | 'paused' | 'stopped' = 'off'

const ownBrowser = () => {
  try { if (localStorage.getItem('bcl_internal') === '1') return true } catch { /* storage blocked */ }
  return /(^|; )bcl_uncounted=1/.test(document.cookie)
}

let recordedAt = ''

// Checked once per full page load, before any page change inside the site.
let cleanArrival: boolean | null = null
function arrivedClean(): boolean {
  if (!canRecord(location.pathname)) return false
  try {
    const from = new URL(document.referrer)
    return from.hostname !== location.hostname || canRecord(from.pathname)
  } catch { return true /* no page before this one */ }
}

export function startClarity() {
  cleanArrival ??= arrivedClean()
  if (!cleanArrival || state === 'on' || state === 'stopped' || location.hostname !== 'birthchartlibrary.com') return
  if (!recordingsAccepted() || ownBrowser() || isSignedIn() || !canRecord(location.pathname)) return
  const w = window as WithClarity, again = state === 'paused'
  state = 'on'
  recordedAt = location.href
  if (again) { w.clarity?.('start'); return }
  const queue: Clarity = (...args) => { (queue.q = queue.q ?? []).push(args) }
  w.clarity = w.clarity ?? queue
  // Accept covers analytics. Ads are never part of it.
  w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.clarity.ms/tag/${CLARITY_ID}`
  document.head.appendChild(s)
}

/** Before a page change. Until the script has loaded, calls wait in its queue and run in order. */
export function pauseClarity() {
  if (state !== 'on') return
  state = 'paused'
  const stop = () => (window as WithClarity).clarity?.('stop')
  if (canRecord(location.pathname)) { stop(); return }
  // Back or Forward to a private page: the address has already changed, and Clarity labels its last save with whatever
  // address it finds. So the recorded page's address goes back for the moment it takes to stop.
  const here = location.href, entry = history.state
  history.replaceState(entry, '', recordedAt)
  try { stop() } finally { history.replaceState(entry, '', here) }
}

/** Off until the next full page load. */
export function stopClarity() {
  pauseClarity()
  state = 'stopped'
}
