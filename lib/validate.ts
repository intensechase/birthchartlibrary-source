const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// One bare address, lowercased and trimmed first. "Name <x@y.com>" or "a@b.com,c@d.com" would get past a limit kept per address while
// the mail service still delivers to the real address inside (security reviews 12/13 and 12/30).
const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z0-9-]{2,}$/
export function isBareEmail(addr: string): boolean {
  return addr.length <= 254 && EMAIL_RE.test(addr)
}

/** HH:MM on a 24 hour clock. */
export function isClockTime(v: unknown): v is string {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
}

/** YYYY-MM-DD and on the calendar (February 30 would roll into March). */
export function isRealDate(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

export function isValidId(id: unknown): id is string {
  return typeof id === 'string' && UUID_RE.test(id)
}

export function validateCoordinates(lat: unknown, lng: unknown): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return 'Invalid coordinates'
  if (isNaN(lat) || isNaN(lng)) return 'Invalid coordinates'
  if (lat < -90 || lat > 90) return 'Invalid coordinates'
  if (lng < -180 || lng > 180) return 'Invalid coordinates'
  return null
}
