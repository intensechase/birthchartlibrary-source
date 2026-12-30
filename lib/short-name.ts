// What a page calls a celebrity after the first mention: the name people say out
// loud, in one place so headings and bios match (owner 2026-11-24). The last name,
// unless listed here. Rewriting a bio with another name? Change it here too.
const SAID: Record<string, string> = {
  // Royals and first names everyone uses
  'princess-diana': 'Diana', 'prince-harry': 'Harry', 'prince-william': 'William',
  'king-charles-iii': 'Charles', 'camilla-queen-consort': 'Camilla', 'pope-francis': 'Francis',
  'oprah-winfrey': 'Oprah', 'elvis-presley': 'Elvis', 'elton-john': 'Elton', 'ringo-starr': 'Ringo',
  'lemmy-kilmister': 'Lemmy', 'giannis-antetokounmpo': 'Giannis', 'lebron-james': 'LeBron', 'georgina-rodriguez': 'Georgina',
  'mirka-federer': 'Mirka', 'anne-frank': 'Anne', 'dylan-sprouse': 'Dylan', 'serena-williams': 'Serena',
  'aubrey-anderson-emmons': 'Aubrey', 'sabrina-dhowre': 'Sabrina', 'eniko-hart': 'Eniko',
  // Sisters who share a last name
  'khloe-kardashian': 'Khloe', 'kourtney-kardashian': 'Kourtney',
  // A last name that is also a planet
  'freddie-mercury': 'Freddie', 'bruno-mars': 'Bruno Mars',
  // Stage names said whole or in part
  'bad-bunny': 'Bad Bunny', 'cardi-b': 'Cardi B', 'doja-cat': 'Doja Cat', 'lady-gaga': 'Gaga',
  'charli-xcx': 'Charli', 'megan-thee-stallion': 'Megan', 'the-weeknd': 'The Weeknd',
  'notorious-big': 'Biggie', 'post-malone': 'Post Malone', 'lil-nas-x': 'Lil Nas X', 'lil-wayne': 'Lil Wayne',
  'asap-rocky': 'Rocky', 'childish-gambino': 'Gambino', 'agnez-mo': 'Agnez Mo', 'ray-j': 'Ray J',
  'triple-h': 'Triple H', 'malcolm-x': 'Malcolm X', 'hyunjin-hwang': 'Hyunjin',
  'wendy-red-velvet': 'Wendy', 'wooyoung-ateez': 'Wooyoung',
  // Family name first
  'jung-ho-yeon': 'Jung', 'mao-zedong': 'Mao',
  // Last names of more than one word, or with something after them
  'lana-del-rey': 'Del Rey', 'robert-de-niro': 'De Niro', 'ana-de-armas': 'de Armas', 'portia-de-rossi': 'de Rossi',
  'steven-van-zandt': 'Van Zandt', 'vincent-van-gogh': 'van Gogh', 'wayde-van-niekerk': 'van Niekerk',
  'bashar-al-assad': 'Assad', 'jada-pinkett-smith': 'Pinkett Smith', 'bella-starace-sainati': 'Starace Sainati',
  'martin-luther-king-jr': 'King', 'robert-downey-jr': 'Downey', 'june-carter-cash': 'Carter Cash',
}

// A saved chart's default label ("My Chart") stays whole: its first word alone read "My’s Venus" (owner 12/13).
// So do the calculator's stand-ins for a blank name: "First’s Venus" read oddly too (12/30).
const firstWord = (name: string) => (/^my\s|^(first|second) person$/i.test(name) ? name : name.split(' ')[0])

// A saved chart (a friend, or "this person" on a shared link): the first name, and the placeholder stays whole.
export const PLACEHOLDER_NAME = 'this person'
export const friendName = (name: string) => (name === PLACEHOLDER_NAME ? name : firstWord(name))

export function shortName(name: string, slug?: string | null): string {
  if (slug && SAID[slug]) return SAID[slug]
  return name.replace(/\s*\(.*\)$/, '').split(' ').pop() || name
}

// Two people side by side: first names when the short names would be the same
// (a couple or a family), and always for a visitor's own chart (no slug).
export function shortNames(a: { name: string; slug?: string | null }, b: { name: string; slug?: string | null }): [string, string] {
  const x = a.slug ? shortName(a.name, a.slug) : firstWord(a.name)
  const y = b.slug ? shortName(b.name, b.slug) : firstWord(b.name)
  const end = (n: string) => n.split(' ').pop() // Pinkett Smith and Smith
  return end(x) === end(y) ? [firstWord(a.name), firstWord(b.name)] : [x, y]
}
