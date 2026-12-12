// Compatibility hub copy (owner 12/1: main idea 1, "Sun signs are the first date, the whole chart is the
// marriage"; DRAFT until the owner OKs it). Couples from data/celebrity-couples.csv (status + year from
// there); placements from each person's own chart, all four timed (AA/A), checked 12/1. Element scores
// quoted from ELEMENT_SCORE in lib/interpretations/compatibility-helpers.ts (Earth+Air 50, Air+Water 45).

export const COMPAT_INTRO = [
  'Two Sun signs tell you whether the first conversation goes well. Whether it lasts is in the rest of the chart: the Moons, the Venuses, the Mars.',
  'Sign compatibility is the first date. It is worth a look, and it is free. Just don’t cancel the second date over it.',
]

export const COMPAT_HOW: { lead: string; text: string }[] = [
  { lead: 'Element is the shortcut.', text: 'Same element: easy. Fire with air, earth with water: each feeds the other. Every other mix has to work at it: fire and water make steam, earth and air talk past each other.' },
  { lead: 'Opposites share a rhythm.', text: 'Signs across the wheel from each other, like Aries and Libra, are the same mode, one starting, holding or adapting from the other side. The pull is real, and so is the tug of war.' },
  { lead: 'The Moon is who you live with.', text: 'The Sun is who someone is at a party. The Moon is who they are at 11 at night with a cold. Two Moons that get along can carry two Suns that don’t.' },
  { lead: 'Venus and Mars are the spark.', text: 'Venus shows what someone finds lovely, Mars what they go after. When one person’s Venus lands in the other’s Sun sign, or a Mars meets a Venus, people notice.' },
  { lead: 'A hard pair is not a no.', text: 'Every score on these pages describes friction, not a verdict.' },
]

export interface CoupleExample { a: { name: string; slug: string }; b: { name: string; slug: string }; title: string; text: string }

// coupleHref(a.slug, b.slug) builds the link (CSV order).
export const COMPAT_COUPLES: CoupleExample[] = [
  { a: { name: 'Garth Brooks', slug: 'garth-brooks' }, b: { name: 'Trisha Yearwood', slug: 'trisha-yearwood' },
    title: 'Air and earth, one Moon',
    text: 'An Aquarius and a Virgo, the kind of pair this site scores 50 out of 100. Then you look at the Moons: both in Pisces. Married since 2005.' },
  { a: { name: 'Justin Timberlake', slug: 'justin-timberlake' }, b: { name: 'Jessica Biel', slug: 'jessica-biel' },
    title: 'The lowest element score on the site',
    text: 'His Sun is in Aquarius, hers in Pisces: air and water, a 45. But her Venus is in Aquarius, his own sign, and her Moon is in Gemini, another air sign. Married since 2012.' },
  { a: { name: 'Tom Hanks', slug: 'tom-hanks' }, b: { name: 'Rita Wilson', slug: 'rita-wilson' },
    title: 'When the first date goes fine too',
    text: 'A Cancer and a Scorpio, two water Suns, the easy kind. Underneath, both Moons are in Leo and their two Mars sit two degrees apart in Pisces. Married since 1988.' },
]
