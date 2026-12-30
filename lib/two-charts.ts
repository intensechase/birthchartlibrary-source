// Lesson 45 (synastry): Frida Kahlo's and Diego Rivera's planets, from the site's own engine (12/30/2026). His birth time isn't
// known, so his are for noon, and every line here holds from midnight to midnight that day (checked: 0.8 to 1.6, 4.2 to 4.3,
// 4.1 to 4.9, and 4.1 to 4.8 degrees from exact). His Moon stays in Taurus all day, but has no line for that reason.
export const FRIDA: Record<string, number> = { SUN: 103.38, MOON: 59.71, MERCURY: 126.33, VENUS: 84.34, MARS: 283.39, JUPITER: 110.44, SATURN: 357.45 }
export const DIEGO: Record<string, number> = { SUN: 256.66, MOON: 44.43, MERCURY: 245.07, VENUS: 258, MARS: 287.84, JUPITER: 208.6, SATURN: 111.43 }
type Label = [number, number, 'start' | 'middle' | 'end']
export interface Meeting { tab: string; her: string; his: string; angle: number; name: string; kind: 'easy' | 'hard' | 'either'; title: string; text: string; herAt: Label; hisAt: Label }
export const MEETINGS: Meeting[] = [
  { tab: 'Talk', her: 'MERCURY', his: 'MERCURY', angle: 120, name: 'trine', kind: 'easy', herAt: [217, 270, 'middle'], hisAt: [201, 94, 'end'],
    title: 'They understand each other', text: 'Mercury is how a person talks and thinks. Hers and his are a third of the circle apart, which is an easy distance.' },
  { tab: 'Warmth', her: 'VENUS', his: 'JUPITER', angle: 120, name: 'trine', kind: 'easy', herAt: [174, 282, 'middle'], hisAt: [255, 122, 'end'],
    title: 'They enjoy each other', text: 'Venus is what she loves, and Jupiter is where he\u2019s generous. They\u2019re also a third of the circle apart, so this is easy, too.' },
  { tab: 'Friction', her: 'SUN', his: 'MARS', angle: 180, name: 'opposition', kind: 'hard', herAt: [194, 281, 'middle'], hisAt: [170, 75, 'start'],
    title: 'They pull against each other', text: 'The Sun is who she\u2019s aiming to be, and Mars is how he pushes. They\u2019re on opposite sides of the circle.' },
  { tab: 'Drive', her: 'MARS', his: 'MARS', angle: 0, name: 'conjunction', kind: 'either', herAt: [191, 125, 'start'], hisAt: [170, 75, 'start'],
    title: 'They push the same way', text: 'Both have Mars in Capricorn, almost in the same spot. That\u2019s a good team, or two people who both want to drive.' },
]
export const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180)
