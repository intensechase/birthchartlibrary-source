// The five aspects in short lines, for the aspects page's list (AspectSky) and the top of each aspect's own page.
export type AspectKind = 'easy' | 'hard' | 'blend'
export const ASPECT_GROUPS: { kind: AspectKind; title: string; sub: string; rows: { slug: string; short: string; text: string }[] }[] = [
  { kind: 'easy', title: 'Easy', sub: 'they cooperate', rows: [
    { slug: 'sextile', short: 'A helping hand, if you take it', text: 'Two planets that get along when you give them a reason to. The help is there, but you have to use it.' },
    { slug: 'trine', short: 'Comes naturally', text: 'Two planets that work together without being asked. It can be so easy that you forget it\u2019s a strength.' },
  ] },
  { kind: 'hard', title: 'Hard', sub: 'they pull against each other', rows: [
    { slug: 'square', short: 'Friction that gets things moving', text: 'Two planets that want different things at the same time. They get in each other\u2019s way, and sorting it out is often how things get done.' },
    { slug: 'opposition', short: 'A tug of war', text: 'Two planets facing each other across the chart. You lean toward one, then the other, and learn to make room for both.' },
  ] },
  { kind: 'blend', title: 'Goes either way', sub: 'it depends on the two', rows: [
    { slug: 'conjunction', short: 'Side by side, acting as one', text: 'Two planets in the same spot act as one. Whether that feels easy depends on which two they are.' },
  ] },
]
export const groupOf = (slug: string) => ASPECT_GROUPS.find(g => g.rows.some(r => r.slug === slug))!
export const lineOf = (slug: string) => groupOf(slug).rows.find(r => r.slug === slug)!.text

// Which signs it joins. The wheel's first planet sits in the middle of Aries, so within the orb these always hold.
export const SIGNS_APART: Record<string, string> = {
  conjunction: 'Side by side, usually in the same sign.',
  sextile: 'Two signs apart. From Aries, that\u2019s Gemini or Aquarius.',
  square: 'Three signs apart. From Aries, that\u2019s Cancer or Capricorn.',
  trine: 'Four signs apart, in the same element. Aries, Leo, and Sagittarius are all fire.',
  opposition: 'Six signs apart, straight across. From Aries, that\u2019s Libra.',
}
