// How long each sign takes to come up over the eastern horizon, for the rising signs lesson (components/redesign/EastSky.tsx).
// The zodiac meets the horizon at a changing slant, so some signs climb almost straight up and others slide along it.
// Standard spherical astronomy (oblique ascension), so the page never says "two hours" for all twelve.
const RAD = Math.PI / 180, TILT = 23.436 * RAD, SIDEREAL_MIN = 3.98905   // clock minutes per degree the sky turns
export const NEW_YORK = 40.7

/** Clock minutes for each sign, Aries first, at a latitude below the polar circles. */
export function riseMinutes(latitude: number): number[] {
  const oblique = (lon: number) => {
    const l = lon * RAD
    const ra = Math.atan2(Math.sin(l) * Math.cos(TILT), Math.cos(l)), dec = Math.asin(Math.sin(TILT) * Math.sin(l))
    return (ra - Math.asin(Math.tan(latitude * RAD) * Math.tan(dec))) / RAD
  }
  return Array.from({ length: 12 }, (_, i) => ((oblique(i * 30 + 30) - oblique(i * 30) + 720) % 360) * SIDEREAL_MIN)
}

/** "1 hour 25 minutes", to the nearest five minutes. */
export function inWords(minutes: number): string {
  const m = Math.round(minutes / 5) * 5, h = Math.floor(m / 60), rest = m % 60
  return [h ? `${h} hour${h > 1 ? 's' : ''}` : '', rest ? `${rest} minutes` : ''].filter(Boolean).join(' ')
}
