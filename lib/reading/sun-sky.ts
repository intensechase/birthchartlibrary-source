// Where the Sun was in the sky at birth, in plain words (owner 12/15, Sun session II, choice "c").
// The time of day is a fact the code knows, so the code says it: house texts never state an hour,
// because hour-by-house only holds in quadrant house systems (Whole Sign breaks it).
// Worked from the chart itself: the Sun's hour angle (from the Midheaven) and the birth latitude.
// Accurate to a few minutes, which is plenty for "about two hours before sunrise".

const OBLIQUITY = 23.44 * Math.PI / 180
const RAD = Math.PI / 180

/** Right ascension (degrees) of a point on the ecliptic. */
function rightAscension(lon: number): number {
  const l = lon * RAD
  return (Math.atan2(Math.sin(l) * Math.cos(OBLIQUITY), Math.cos(l)) / RAD + 360) % 360
}

const about = (h: number) => {
  const n = Math.round(h)
  return n <= 1 ? 'about an hour' : `about ${['', '', 'two', 'three'][n] ?? n} hours`
}

/**
 * One plain sentence: "The Sun was still below the eastern horizon, about two hours before sunrise."
 * Null when the inputs are missing. Same words for "you" and third-person charts.
 */
export function sunSkyLine(sunLon: number | null | undefined, mcLon: number | null | undefined, lat: number | null | undefined): string | null {
  if (sunLon == null || mcLon == null || lat == null) return null
  const dec = Math.asin(Math.sin(OBLIQUITY) * Math.sin(sunLon * RAD))
  // Hour angle in hours, -12..12: negative = morning (east of the meridian), positive = afternoon.
  let ha = (rightAscension(mcLon) - rightAscension(sunLon)) / 15
  ha = ((ha + 36) % 24) - 12
  // Half the length of the day: the hour angle of sunrise and sunset (with the usual -0.833° for refraction).
  const phi = lat * RAD
  const cosH0 = (Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec))
  if (cosH0 > 1) return 'The Sun stayed below the horizon all that day, the way it does near the poles in winter.'
  if (cosH0 < -1) return 'The Sun never set that day, the way it does near the poles in summer.'
  const h0 = Math.acos(cosH0) / RAD / 15

  if (Math.abs(ha) <= h0) {
    const sinceRise = ha + h0, toSet = h0 - ha
    if (sinceRise < 0.5) return 'The Sun had just come up over the eastern horizon.'
    if (toSet < 0.5) return 'The Sun was just going down in the west.'
    if (sinceRise < 3.5) return `The Sun was low in the east, ${about(sinceRise)} after sunrise.`
    if (toSet < 3.5) return `The Sun was sinking in the west, ${about(toSet)} before sunset.`
    if (Math.abs(ha) < 1) return 'The Sun was near its highest point of the day, around midday.'
    return ha < 0 ? 'The Sun was climbing toward its midday high.' : 'The Sun was past its midday high and heading west.'
  }
  const sinceSet = ha > 0 ? ha - h0 : 24 + ha - h0
  const toRise = ha < 0 ? -h0 - ha : 24 - ha - h0
  if (sinceSet < 0.5) return 'The Sun had just gone down in the west.'
  if (toRise < 0.5) return 'The Sun was just about to come up in the east.'
  if (toRise < 3.5) return `The Sun was still below the eastern horizon, ${about(toRise)} before sunrise.`
  if (sinceSet < 3.5) return `The Sun had set ${about(sinceSet)} earlier.`
  if (Math.abs(ha) > 11) return 'The Sun was at its lowest point, around midnight.'
  return ha > 0 ? 'The Sun was well below the horizon, late in the evening.' : 'The Sun was well below the horizon, in the small hours before dawn.'
}
