// A birthday list asks for up to 250 Moon signs at once. Right after a restart the engine must start once, not once a person
// (12/30: the first list after a deploy held the server up so long that its database call gave up).
const init = jest.fn(async () => {
  await new Promise(r => setTimeout(r, 5))
  return { wasm: { FS: { writeFile: jest.fn() }, _malloc: () => 0, _free: jest.fn(), getValue: () => 45, _swe_calc_ut: () => 0 } }
})
jest.mock('sweph-wasm', () => ({ __esModule: true, default: { init: () => init() } }))

import { moonSignAt } from '@/lib/swisseph/calculate'

it('starts the chart engine once for many people at once, and again only after a failed start', async () => {
  init.mockRejectedValueOnce(new Error('no memory'))
  await expect(moonSignAt(2447892.5)).rejects.toThrow('no memory')
  const signs = await Promise.all(Array.from({ length: 128 }, (_, i) => moonSignAt(2447892.5 + i)))
  expect(init).toHaveBeenCalledTimes(2)
  expect(new Set(signs)).toEqual(new Set(['Taurus']))
})
