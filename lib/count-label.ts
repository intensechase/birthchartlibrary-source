// A count for titles and descriptions: "590+" for 592, so a title doesn't change
// with every new profile, yet stays true (build guide rule 4: numbers come from
// the database, never typed into copy). Under 100 it gives the exact number.
export function roundedCount(n: number): string {
  if (n < 100) return String(n)
  return `${Math.floor(n / 10) * 10}+`
}

// The one count typed by hand: the header is on every page and loads no data. Raise it when more charts open (45,000+ with the A-rated ones).
export const LIBRARY_SIZE = '38,000+'

// The size of the whole library, for "more than N": down to the thousand, and past 45,000 to the five thousand, so it
// stays true if some people come out (owner 12/30: "more than 45,000" once the A-rated charts open).
export function librarySize(n: number): string {
  const step = n >= 45000 ? 5000 : 1000
  return (Math.floor(n / step) * step).toLocaleString('en-US')
}
