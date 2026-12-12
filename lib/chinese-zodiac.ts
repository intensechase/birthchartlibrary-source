// Chinese Zodiac data — animals, elements, years, and descriptions

export const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'] as const
export const ELEMENTS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'] as const

export const ANIMAL_EMOJI: Record<string, string> = {
  Rat: '🐀', Ox: '🐂', Tiger: '🐅', Rabbit: '🐇', Dragon: '🐉', Snake: '🐍',
  Horse: '🐴', Goat: '🐐', Monkey: '🐒', Rooster: '🐓', Dog: '🐕', Pig: '🐖',
}

export function getChineseZodiac(year: number): { animal: string; element: string } {
  const animalIndex = (year - 4) % 12
  const elementIndex = Math.floor(((year - 4) % 10) / 2)
  return { animal: ANIMALS[animalIndex], element: ELEMENTS[elementIndex] }
}

export function getYearsForAnimal(animal: string): number[] {
  const idx = ANIMALS.indexOf(animal as typeof ANIMALS[number])
  if (idx === -1) return []
  const years: number[] = []
  for (let y = 1924; y <= 2043; y++) {
    if ((y - 4) % 12 === idx) years.push(y)
  }
  return years
}

// Writing (animal, element and animal+element texts) lives in site_texts since 12/12: read it with
// lib/content/cz-texts.ts (server only). Only facts stay here. AGPL plan, docs/site/2026-12-11-agpl-plan.md.

// Chinese New Year start dates (month, day) for each calendar year 1924-2047.
// The CZ year for calendar year Y runs from CNY_DATES[Y] through the day before CNY_DATES[Y+1].
export const CNY_DATES: Record<number, [number, number]> = {
  1924:[2,5],  1925:[1,24], 1926:[2,13], 1927:[2,2],  1928:[1,23],
  1929:[2,10], 1930:[1,30], 1931:[2,17], 1932:[2,6],  1933:[1,26],
  1934:[2,14], 1935:[2,4],  1936:[1,24], 1937:[2,11], 1938:[1,31],
  1939:[2,19], 1940:[2,8],  1941:[1,27], 1942:[2,15], 1943:[2,5],
  1944:[1,25], 1945:[2,13], 1946:[2,2],  1947:[1,22], 1948:[2,10],
  1949:[1,29], 1950:[2,17], 1951:[2,6],  1952:[1,27], 1953:[2,14],
  1954:[2,3],  1955:[1,24], 1956:[2,12], 1957:[1,31], 1958:[2,18],
  1959:[2,8],  1960:[1,28], 1961:[2,15], 1962:[2,5],  1963:[1,25],
  1964:[2,13], 1965:[2,2],  1966:[1,21], 1967:[2,9],  1968:[1,30],
  1969:[2,17], 1970:[2,6],  1971:[1,27], 1972:[2,15], 1973:[2,3],
  1974:[1,23], 1975:[2,11], 1976:[1,31], 1977:[2,18], 1978:[2,7],
  1979:[1,28], 1980:[2,16], 1981:[2,5],  1982:[1,25], 1983:[2,13],
  1984:[2,2],  1985:[2,20], 1986:[2,9],  1987:[1,29], 1988:[2,17],
  1989:[2,6],  1990:[1,27], 1991:[2,15], 1992:[2,4],  1993:[1,23],
  1994:[2,10], 1995:[1,31], 1996:[2,19], 1997:[2,7],  1998:[1,28],
  1999:[2,16], 2000:[2,5],  2001:[1,24], 2002:[2,12], 2003:[2,1],
  2004:[1,22], 2005:[2,9],  2006:[1,29], 2007:[2,18], 2008:[2,7],
  2009:[1,26], 2010:[2,14], 2011:[2,3],  2012:[1,23], 2013:[2,10],
  2014:[1,31], 2015:[2,19], 2016:[2,8],  2017:[1,28], 2018:[2,16],
  2019:[2,5],  2020:[1,25], 2021:[2,12], 2022:[2,1],  2023:[1,22],
  2024:[2,10], 2025:[1,29], 2026:[2,17], 2027:[2,6],  2028:[1,26],
  2029:[2,13], 2030:[2,3],  2031:[1,23], 2032:[2,11], 2033:[1,31],
  2034:[2,19], 2035:[2,8],  2036:[1,28], 2037:[2,15], 2038:[2,4],
  2039:[1,24], 2040:[2,12], 2041:[2,1],  2042:[1,22], 2043:[2,10],
  2044:[1,30], 2045:[2,17], 2046:[2,6],  2047:[1,26],
}

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
]

export function formatCNYStart(year: number): string | null {
  const d = CNY_DATES[year]
  if (!d) return null
  return `${MONTH_NAMES[d[0] - 1]} ${d[1]}, ${year}`
}

export function formatCNYEnd(year: number): string | null {
  const next = CNY_DATES[year + 1]
  if (!next) return null
  const d = new Date(year + 1, next[0] - 1, next[1])
  d.setDate(d.getDate() - 1)
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${year + 1}`
}

// Recent years mapped to animals (for SEO year pages)
export const YEAR_RANGE = Array.from({ length: 124 }, (_, i) => 1924 + i) // 1924-2047

// Redesign: the animal's character in a disc tinted by the year's element (the site
// has no animal icons, and emoji render differently on every device).
export const ANIMAL_CHAR: Record<string, string> = { Rat: '鼠', Ox: '牛', Tiger: '虎', Rabbit: '兔', Dragon: '龍', Snake: '蛇', Horse: '馬', Goat: '羊', Monkey: '猴', Rooster: '雞', Dog: '狗', Pig: '豬' }
export const CZ_ELEMENT_COLOR: Record<string, string> = { Wood: '#8FCB8F', Fire: '#FF8A65', Earth: '#C2AE93', Metal: '#D4DCEB', Water: '#5FA8F0' }

// "Best with Dragon, Monkey, Ox. Challenging with Horse." as two fact tiles.
export function compatTiles(text: string): { label: string; value: string }[] {
  const best = text.match(/Best with ([^.]+)\./)?.[1]
  const hard = text.match(/Challenging with ([^.]+)\./)?.[1]
  return [...(best ? [{ label: 'Best with', value: best }] : []), ...(hard ? [{ label: 'Harder with', value: hard }] : [])]
}

// SQL matching birth dates inside the given zodiac years (Chinese New Year to the
// day before the next one). Built only from the CNY_DATES constants, never input.
export function czYearsSql(years: number[]): string {
  const parts = years.filter(y => CNY_DATES[y] && CNY_DATES[y + 1]).map(y => {
    const [m, d] = CNY_DATES[y], [m2, d2] = CNY_DATES[y + 1]
    return `(birth_date >= make_date(${y}, ${m}, ${d}) AND birth_date < make_date(${y + 1}, ${m2}, ${d2}))`
  })
  return parts.length ? `(${parts.join(' OR ')})` : 'false'
}

// The Chinese year a birth date (YYYY-MM-DD) belongs to: a birth before that
// calendar year's new year counts in the year before. Null outside the table
// (each answer needs a start date and the next year's start date).
export function chineseYearOf(date: string): number | null {
  const [y, m, d] = date.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d || !CNY_DATES[y]) return null
  const [sm, sd] = CNY_DATES[y]
  const cy = (m < sm || (m === sm && d < sd)) ? y - 1 : y
  return CNY_DATES[cy] && CNY_DATES[cy + 1] ? cy : null
}
