// Births recorded in the old (Julian) calendar, and the same day in today's (Gregorian) calendar.

/** "1529-07-20" in the Julian calendar -> "1529-07-30" in today's. Goes through a plain day count, so the gap is right in any century. */
export function julianToGregorian(date: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m) return null
  const [y, mo, d] = m.slice(1).map(Number)
  const a = Math.floor((14 - mo) / 12), Y = y + 4800 - a, M = mo + 12 * a - 3
  const dayNumber = d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - 32083
  // 2440588 is January 1, 1970; JavaScript dates use today's calendar for every year.
  return new Date((dayNumber - 2440588) * 86400000).toISOString().slice(0, 10)
}
