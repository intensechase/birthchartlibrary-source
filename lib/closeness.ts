/** Letters to change, add, or drop to turn one word into the other. */
function edits(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

/** How close a misspelled search is to a name, 0 to 1: each typed word against its nearest word in the name, averaged. Both already through searchKey. */
export function closeness(typed: string, name: string): number {
  const words = typed.split(' ').filter(Boolean), names = name.split(' ').filter(Boolean)
  if (!words.length || !names.length) return 0
  return words.reduce((sum, w) => sum + Math.max(...names.map(n => 1 - edits(w, n) / Math.max(w.length, n.length))), 0) / words.length
}
