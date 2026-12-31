import { cookiesDeclined } from '@/lib/cookie-choice'
import { safeLocalGet, safeLocalSet } from '@/lib/safe-storage'

// The day this browser first made a chart, kept in the browser and never sent.
// The server only hears "first" or "returned", with nothing to tell who.
// Declined cookies = nothing kept, nothing said.
const KEY = 'bcl-been-here'
const DAY = 86400000
const RETURN_DAYS = 30

export function isFirstChart(): boolean {
  return !cookiesDeclined() && !safeLocalGet(KEY)
}

export function markFirstChart(now = Date.now()) {
  if (isFirstChart()) safeLocalSet(KEY, `${now}`)
}

// 'returned' = came back on a later day within 30 days and has not been counted yet.
export function returnState(stored: string | null, now: number): 'none' | 'returned' {
  if (!stored || stored.endsWith(':counted')) return 'none'
  const then = Number(stored)
  if (!Number.isFinite(then)) return 'none'
  const days = (now - then) / DAY
  const laterDay = new Date(now).toDateString() !== new Date(then).toDateString()
  return laterDay && days <= RETURN_DAYS ? 'returned' : 'none'
}

// Chart page loads and panel opens (12/8): a bare count, nothing stored, skipped if cookies were declined.
export function countEvent(event: 'chart_view' | 'library_view' | 'panel_open') {
  if (cookiesDeclined()) return
  fetch('/api/tally', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event }) }).catch(() => {})
}

export function countReturn() {
  if (cookiesDeclined()) return
  const stored = safeLocalGet(KEY)
  if (returnState(stored, Date.now()) !== 'returned') return
  safeLocalSet(KEY, `${stored}:counted`)
  const within7 = (Date.now() - Number(stored)) / DAY <= 7
  fetch('/api/tally', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'returned', within7 }) }).catch(() => {})
}
