// The map often lists one city twice, as the city and as its council area, a few miles apart. Same name and within
// about half a degree: keep the first. Two towns that only share a name are farther apart, so both stay.
export function dropRepeats<T extends { shortName: string; lat: number; lng: number }>(list: T[]): T[] {
  return list.filter((o, i) => !list.slice(0, i).some(p => p.shortName === o.shortName && Math.abs(p.lat - o.lat) < 0.5 && Math.abs(p.lng - o.lng) < 0.5))
}
