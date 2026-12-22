import { afterSignIn } from '@/lib/safe-next'

test('signing in from the home page goes to the chart; other pages come back', () => {
  for (const v of ['/', '/?utm_source=x', '/#top', undefined, '//evil.com', 'https://evil.com']) expect(afterSignIn(v)).toBeNull()
  expect(afterSignIn('/celebrity-birth-charts/zendaya')).toBe('/celebrity-birth-charts/zendaya')
  expect(afterSignIn('/birth-chart/12/edit')).toBe('/birth-chart/12/edit')
})
