// Puts the two people's names into a comparison text (owner 12/30: readers kept looking up to see who "the Mars
// person" was). A text marks where a name goes; the mark follows the planet, so names cannot be swapped by accident.
//   {MARS}               Kel’s Mars        your Mars
//   {MARS:who}           Kel               you
//   {MARS:whose}         Kel’s             your
//   {MARS:they}          they              you        (also them, their, theirs, themselves)
//   {MARS:wants|want}    wants             want       (after who; after "they" write the plain verb)
//   {PAIR}               these two         you two    (when either is the reader)
//   {PAIR:the two|you two}   any other wording for the pair, for them and for the reader
// In a house text, {OTHER:...} is the person whose house it is. A text without marks comes out unchanged.
export const YOU = 'You'

const YOURS: Record<string, string> = { they: 'you', them: 'you', their: 'your', theirs: 'yours', themselves: 'yourself' }
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const title = (planet: string) => upper(planet.toLowerCase())
// Stand-ins for a name nobody gave. "Someone" (a shared link) stays in titles; in a sentence it read as anybody at all.
const inSentence = (name: string) =>
  /^someone$/i.test(name) ? 'the other person' : /^(first|second) person$/i.test(name) ? `the ${name.toLowerCase()}` : name

// The start of the text, a paragraph or a sentence; three dots carry on the same sentence.
const atStart = (before: string) => /(^|\n|(^|[^.])[.!?]['"’”)]?\s+)$/.test(before)

export function fillNames(text: string, people: Record<string, string>): string {
  return text.replace(/\{([A-Z]+)(?::([^{}]*))?\}/g, (_, key: string, form: string | undefined, at: number) => {
    if (key === 'PAIR') {
      const [they, you] = (form?.includes('|') ? form : 'these two|you two').split('|')
      const pair = Object.values(people).includes(YOU) ? you : they
      return atStart(text.slice(0, at)) ? upper(pair) : pair
    }
    const known = Object.prototype.hasOwnProperty.call(people, key)
    const you = known && people[key] === YOU
    const name = known ? inSentence(people[key]) : key === 'OTHER' ? 'the other person' : `the ${title(key)} person`
    let out: string
    if (form === undefined) out = known && key !== 'OTHER' ? `${you ? 'your' : `${name}’s`} ${title(key)}` : name
    else if (form === 'whose') out = you ? 'your' : `${name}’s`
    else if (form in YOURS) out = you ? YOURS[form] : form
    else if (form.includes('|')) out = form.split('|')[you ? 1 : 0]
    else out = you ? 'you' : name
    return atStart(text.slice(0, at)) ? upper(out) : out
  })
}

// One contact: whose planet each is. Two of the same planet has no "Mars person", so only {PAIR} is filled.
export const contactPeople = (x: { planet1: string; planet2: string }, a: string, b: string): Record<string, string> =>
  x.planet1 === x.planet2 ? { PAIR: a === YOU || b === YOU ? YOU : '' } : { [x.planet1]: a, [x.planet2]: b }
