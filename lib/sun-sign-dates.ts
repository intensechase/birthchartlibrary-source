// Usual Sun sign start dates, shared by /born-on/<month>-<day> and its share card.
// The exact day the Sun changes sign moves by a day or so with the year and time zone, so days next
// to a start date are flagged as a cusp rather than guessed.
export const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
export const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export const MONTH_LABELS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const STARTS: [number, number, string][] = [
  [1, 20, 'Aquarius'], [2, 19, 'Pisces'], [3, 21, 'Aries'], [4, 20, 'Taurus'], [5, 21, 'Gemini'], [6, 21, 'Cancer'],
  [7, 23, 'Leo'], [8, 23, 'Virgo'], [9, 23, 'Libra'], [10, 23, 'Scorpio'], [11, 22, 'Sagittarius'], [12, 22, 'Capricorn'],
]
export function sunSignOf(month: number, day: number): { sign: string; other: string | null } {
  const i = STARTS.findIndex(([m, d]) => m === month && day < d)
  const idx = i >= 0 ? (i + 11) % 12 : STARTS.findIndex(([m]) => m === month)
  const sign = STARTS[idx][2]
  const [sm, sd] = STARTS[idx]
  const next = STARTS[(idx + 1) % 12]
  // The Sun enters a sign up to two days before the usual start date (rarely after it), so the
  // start day itself and the two days before it can belong to either sign.
  const other = sm === month && day === sd ? STARTS[(idx + 11) % 12][2] : next[0] === month && next[1] - day >= 1 && next[1] - day <= 2 ? next[2] : null
  return { sign, other }
}

// "march-21" -> { month: 3, day: 21, label: "March 21" }, or null for anything that isn't a real date.
export function parseMonthDay(slug: string): { month: number; day: number; label: string } | null {
  const match = slug.match(/^([a-z]+)-(\d{1,2})$/)
  if (!match) return null
  const m = MONTHS.indexOf(match[1])
  const day = parseInt(match[2], 10)
  if (m === -1 || day < 1 || day > MONTH_DAYS[m]) return null
  return { month: m + 1, day, label: `${MONTH_LABELS[m]} ${day}` }
}
