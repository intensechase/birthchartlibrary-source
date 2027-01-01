import { entryHref, opening, shelf } from '@/lib/interp-finder'

test('an opening is one or two whole sentences', () => {
  expect(opening('Leo is the sign of the heart. People here are warm, and they want what they do to matter. More.')).toBe('Leo is the sign of the heart. People here are warm, and they want what they do to matter.')
  expect(opening('This one is long enough to stand on its own as the first sentence. Next.')).toBe('This one is long enough to stand on its own as the first sentence.')
  expect(opening(`A first sentence of forty characters or so. ${'x'.repeat(140)}.`)).toBe('A first sentence of forty characters or so.')
})
test('addresses match the entry pages', () => {
  expect(entryHref('NORTH_NODE', 'Leo')).toBe('/interpretations/north-node-in-leo')
  expect(entryHref('SUN', 9)).toBe('/interpretations/sun-in-house-9')
})
test('the shelf has 288 entries, 24 of them lit, a sign and a house on each row', () => {
  const rows = shelf()
  expect(rows.length * rows[0].lit.length).toBe(288)
  for (const r of rows) expect([r.lit.slice(0, 12).filter(Boolean).length, r.lit.slice(12).filter(Boolean).length]).toEqual([1, 1])
})
