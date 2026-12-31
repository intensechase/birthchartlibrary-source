// The boxes on the library page: what people did, in words a reader would use (owner 12/30/2026). Safe in the browser: no names, no data.
// `key` is the address (/celebrity-birth-charts/category/<key>) and the box column of library_boxes. People can be in more than one.
export interface LibraryBox { key: string; title: string; people: string; front?: true; isNew?: true }

export const LIBRARY_BOXES: LibraryBox[] = [
  { key: 'actor', title: 'Film and TV', people: 'film and TV people', front: true },
  { key: 'musician', title: 'Music', people: 'musicians', front: true },
  { key: 'athlete', title: 'Sport', people: 'athletes', front: true },
  { key: 'politician', title: 'Politics', people: 'politicians', front: true },
  { key: 'writer', title: 'Writers', people: 'writers', front: true },
  { key: 'artist', title: 'Art and Fashion', people: 'artists, designers, and models', front: true },
  { key: 'scientist', title: 'Science', people: 'scientists and doctors', front: true },
  { key: 'astrologer', title: 'Astrologers', people: 'astrologers', front: true, isNew: true },
  { key: 'royalty', title: 'Royalty', people: 'royals and nobles', isNew: true },
  { key: 'business', title: 'Business', people: 'business people' },
  { key: 'internet', title: 'Internet', people: 'internet personalities', isNew: true },
  { key: 'dance', title: 'Dance', people: 'dancers', isNew: true },
  { key: 'thinker', title: 'Thinkers', people: 'philosophers, historians, and economists', isNew: true },
  { key: 'military', title: 'Military', people: 'soldiers and pilots', isNew: true },
  { key: 'religion', title: 'Religion', people: 'religious leaders', isNew: true },
  { key: 'food', title: 'Food', people: 'chefs', isNew: true },
]
export const libraryBox = (key: string) => LIBRARY_BOXES.find(b => b.key === key)

/** "More than" this many: down to the hundred, or to the ten under 1,000, and always below the real number. */
export const boxSize = (n: number) => { const step = n > 1000 ? 100 : 10; return (Math.floor((n - 1) / step) * step).toLocaleString('en-US') }

/** The Born menu: decades from 1900, centuries before that, and one choice for everyone earlier. */
export const eraLabel = (era: string) => (era === 'old' ? 'Before 1700' : `${era}s`)
export const ERA_RE = /^(old|1[78]00|(?:19|20)\d0)$/
