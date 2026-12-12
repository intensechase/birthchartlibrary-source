// Learning path progress kept in the reader's own browser (no account, nothing sent anywhere).
// A lesson counts as opened when its page loads (LessonTag in components/redesign/Learn.tsx);
// /start shows ticks and "continue" from it. Added 12/7 (docs/site/5-review-log.md, recommendations).
const KEY = 'bcl-path-seen'

export function getSeen(): Set<string> {
  try {
    const raw = window.localStorage.getItem(KEY)
    const list = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

export function markSeen(href: string): void {
  try {
    const seen = getSeen()
    if (seen.has(href)) return
    seen.add(href)
    window.localStorage.setItem(KEY, JSON.stringify([...seen]))
  } catch {
    // Private mode or storage full: progress just isn't remembered.
  }
}

export function clearSeen(): void {
  try { window.localStorage.removeItem(KEY) } catch { /* nothing to clear */ }
}
