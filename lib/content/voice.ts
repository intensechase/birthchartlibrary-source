// A sign-and-house ("combined") text replaces the house text on a planet's own card only once it has been rewritten in
// the current voice (Porch Light); until then the card shows the house text (owner 12/24). Charts only: the public pages keep theirs.
// voice-done.json is hand kept: add a text when its rewrite goes live (both versions), then deploy.
import done from './voice-done.json'

const combined = new Set<string>(done.combined)

export const useCombined = (planet: string, sign: string, house: number): boolean => combined.has(`${planet}_${sign}_H${house}`)
