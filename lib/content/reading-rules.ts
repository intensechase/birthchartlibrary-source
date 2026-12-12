// Word checks for reading texts, on top of the STYLE marks (lib/style-marks.ts). Moved here from apply-library.ts 12/11
// (phase 2 step 7) so the write door, the admin editor and the apply scripts share one list. Scripts block every hit
// in a new draft; the door (lib/content/write.ts) blocks only a hit the edit ADDS, so fixing a typo is never refused.
// The '"you"' warning is for third-person library text only: callers skip it for "you" texts.

export const ERR: [RegExp, string][] = [
  [/`|\$\{/, 'backtick or ${'],
  [/\bI\b/, '"I"'],
  [/\b(childhood|grew up|as a child|early home|early on|learned early)\b/i, 'childhood claim'],
  [/\b(illness|disease|anxiety|depression|addiction|therapy|trauma)\b/i, 'health or clinical word'],
  [/\b(karma|fate|destiny|destined)\b/i, 'fate word'],
  [/no formal dignity/i, '"no formal dignity"'],
  [/Lives with this placement/, '"Lives with this placement"'],
  [/\b(Cardinal|Fixed|Mutable) (Fire|Earth|Air|Water)\b/, 'mode and element are lowercase ("cardinal fire")'],
  [/\b(Uranus|Neptune|Pluto) rules\b/, 'modern ruler stated as fact (say "modern astrologers")'],
  [/\brules the \d+(st|nd|rd|th)\b|\bnatively\b/, 'a sign or planet "ruling" a house (say "natural house")'],
]
export const WARN: [RegExp, string][] = [
  [/\b(mother|father|parent)s?\b/i, 'parent mention: fine as a house signification, not as a claim about this person'],
  [/\b(will|eventually|later in life)\b/i, '"will"/"eventually": check it is not a prediction'],
  [/\byou\b/i, '"you": the library is third person (a rare "you see" aside is fine)'],  // skipped for the you kinds
  [/\b(body|health)\b/i, 'body/health: fine as a house topic, not as a claim'],
]

// Quoted speech ("just how I am") is a person talking, not the narrator: the "I" check skips it (12/11: three live
// texts quote it). The other checks still read quotes, since a quoted fate word is still a fate word on the page.
// "World War I" is a numeral, not the narrator (Pluto in Cancer, 12/11).
const unquoted = (t: string) => t.replace(/["“][^"”]*["”]/g, '').replace(/\bWorld War I\b/g, '')

/** ERR labels this text trips (empty = fine). */
export function textErrors(t: string): string[] {
  return ERR.filter(([rx, l]) => rx.test(l === '"I"' ? unquoted(t) : t)).map(([, l]) => l)
}
/** WARN labels; `you` = a "you" text, so the third-person warning is skipped. */
export function textWarnings(t: string, you: boolean): string[] {
  return WARN.filter(([rx, l]) => rx.test(t) && !(you && l.startsWith('"you"'))).map(([, l]) => l)
}
