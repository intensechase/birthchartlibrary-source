import OLD from '@/lib/old-chart-addresses.json'

// Old addresses forward once, straight to the chart (12/30).
it('every old address forwards in one step, to a different, well-formed address', () => {
  const pairs = Object.entries(OLD as Record<string, string>)
  expect(pairs.length).toBeGreaterThan(250)
  for (const [from, to] of pairs) {
    expect(from).toMatch(/^[a-z0-9-]+$/)
    expect(to).toMatch(/^[a-z0-9-]+$/)
    expect(to).not.toBe(from)
    expect(OLD).not.toHaveProperty([to])
  }
})
