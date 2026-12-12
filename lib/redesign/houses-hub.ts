// Houses hub copy (owner OK 12/1; draft + Lilly check in drafts/hubs/astrology-houses.md,
// plan in docs/2026-12-01-HOUSES-HUB-PLAN.md). Lilly lines: Christian Astrology (1647), Book 1, ch. 7, pp. 50-58.
// Examples: Sun in that house (from each chart's own data), finished bio, AA/A time, free photo,
// not on the social blocklist. Change a name only with the owner's OK and a fresh check of the Sun's house.
import { HOUSE_KEYS } from '@/lib/redesign/astro'

export const HOUSES_INTRO = [
  'The houses are the only part of a chart that needs the clock. Two babies born on the same day in the same hospital can share every sign and still live in different houses, because the sky turns a full circle every day and the houses turn with it.',
  'The signs tell you how a planet acts. The houses tell you where in a life it shows up: money, home, work, the people you marry. Same Sun, different room.',
]

export const HOUSES_HOW: { lead: string; text: string }[] = [
  { lead: 'They need a birth time.', text: 'The rising sign, the start of the 1st house, moves about one degree every four minutes. That is why every chart on this site shows how good its birth time is, and why a chart without one leaves the houses out.' },
  { lead: 'The 1st house starts at the rising sign,', text: 'the sign coming up over the eastern horizon when you were born. The rest follow in order, counter clockwise around the wheel.' },
  { lead: 'Not every house gets a planet.', text: 'There are ten planets and twelve houses, so some rooms are always empty. An empty house still has a sign on its door, and that sign still counts.' },
  { lead: 'Some houses are bigger than others.', text: 'This site uses Placidus, the most common system, which cuts the sky by time, so the rooms come out uneven. Charts born very far north or south, where Placidus fails, use Whole Sign houses, where every house is exactly one sign.' },
  { lead: 'Four of them are corners.', text: 'The 1st, 4th, 7th and 10th start at the four angles of the chart: the eastern horizon, the bottom of the sky, the western horizon and the top. Astrologers read planets near a corner as the loudest in the chart.' },
]

export interface HouseEntry { num: number; keys: string; line: string; lilly: string; example: { name: string; slug: string; text: string } }

// keys = HOUSE_KEYS (lib/redesign/astro.ts), the one house one-liner list (12/11)
const ENTRIES: Omit<HouseEntry, 'keys'>[] = [
  { num: 1, line: 'The room people walk into first, before they know anything else about you.', lilly: 'The old books gave it the body and life itself.',
    example: { name: 'Barbra Streisand', slug: 'barbra-streisand', text: 'Barbra Streisand was born with her Sun in the 1st house.' } },
  { num: 2, line: 'What you own, what you earn, and what you would never sell.', lilly: 'William Lilly, the 17th-century English astrologer, put money lent, profit and loss here, and, in a duel, your second.',
    example: { name: 'Elvis Presley', slug: 'elvis-presley', text: 'Elvis Presley was born with the Sun here.' } },
  { num: 3, line: 'Brothers, sisters, neighbors and the drive across town.', lilly: 'In 1647 it got the letters and the rumors.',
    example: { name: 'Jeff Bridges', slug: 'jeff-bridges', text: 'Jeff Bridges, whose older brother Beau went into the same trade, has his Sun here.' } },
  { num: 4, line: 'The bottom of the chart, under your feet: where you come from and where you go when the door closes.', lilly: 'Lilly gave it the father, along with land, houses and “the end of any thing.”',
    example: { name: 'Julia Roberts', slug: 'julia-roberts', text: 'Julia Roberts has her Sun here, at the base of her chart.' } },
  { num: 5, line: 'Whatever you make or do for the joy of it.', lilly: 'Lilly’s list for this house runs children, banquets, alehouses, taverns and plays, which is most of a good weekend.',
    example: { name: 'Beyoncé', slug: 'beyonce', text: 'Beyoncé’s Sun is in the 5th.' } },
  { num: 6, line: 'The job as it is on a Tuesday, and the body that has to show up for it.', lilly: 'The old books gave it servants, small farm animals and sickness: the daily upkeep of a household.',
    example: { name: 'Serena Williams', slug: 'serena-williams', text: 'Serena Williams, who won 23 Grand Slam singles titles, was born with her Sun in the 6th.' } },
  { num: 7, line: 'Everyone you deal with face to face, one at a time.', lilly: 'The 17th century put marriage and public enemies in the same house, and anybody who has been through a divorce knows why.',
    example: { name: 'Dwayne Johnson', slug: 'dwayne-johnson', text: 'Dwayne Johnson’s Sun is in the 7th.' } },
  { num: 8, line: 'Other people’s money and the changes you can’t take back.', lilly: 'In Christian Astrology it holds death, wills and legacies, and the wife’s dowry: money that arrives because of someone else.',
    example: { name: 'Lucille Ball', slug: 'lucille-ball', text: 'Lucille Ball has her Sun in the 8th.' } },
  { num: 9, line: 'Far countries and big ideas.', lilly: 'Voyages beyond the seas, the clergy, dreams, visions and books all live here in the old books.',
    example: { name: 'Marie Curie', slug: 'marie-curie', text: 'Marie Curie, the first person to win two Nobel Prizes, has her Sun in the 9th house.' } },
  { num: 10, line: 'The top of the chart, the part of you the whole street can see.', lilly: 'Lilly gave it honor, office and the mother.',
    example: { name: 'Albert Einstein', slug: 'albert-einstein', text: 'Albert Einstein, Time magazine’s Person of the Century, was born with his Sun in the 10th house.' } },
  { num: 11, line: 'The people you choose, and what you are hoping for when you choose them.', lilly: 'The 1647 list: friends, hope, trust, and “the fidelity or falsenesse of friends,” which is the part people remember.',
    example: { name: 'Meryl Streep', slug: 'meryl-streep', text: 'Meryl Streep’s Sun is in this house.' } },
  { num: 12, line: 'The room with the door shut.', lilly: 'Lilly gave it private enemies, sorrow, imprisonment and “self undoing,” and then, for reasons he does not explain, elephants.',
    example: { name: 'David Bowie', slug: 'david-bowie', text: 'David Bowie is a 12th house Sun.' } },
]

export const HOUSE_ENTRIES: HouseEntry[] = ENTRIES.map(e => ({ ...e, keys: HOUSE_KEYS[e.num] }))
