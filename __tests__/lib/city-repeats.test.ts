import { dropRepeats } from '@/lib/city-repeats'

const at = (shortName: string, lat: number, lng: number) => ({ shortName, lat, lng })

test('one city listed twice is shown once; towns that only share a name both stay', () => {
  const list = [
    at('Sydney, New South Wales, Australia', -33.87, 151.21),
    at('Sydney, New South Wales, Australia', -33.89, 151.2),
    at('Sydney, Nova Scotia, Canada', 46.14, -60.19),
    at('Springfield, Ohio, United States', 39.92, -83.81),
    at('Springfield, Ohio, United States', 41.1, -81.4),
  ]
  expect(dropRepeats(list)).toEqual([list[0], list[2], list[3], list[4]])
})
