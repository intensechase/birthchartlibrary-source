// A count for titles and descriptions: "590+" for 592, so a title doesn't change
// with every new profile, yet stays true (build guide rule 4: numbers come from
// the database, never typed into copy). Under 100 it gives the exact number.
export function roundedCount(n: number): string {
  if (n < 100) return String(n)
  return `${Math.floor(n / 10) * 10}+`
}
