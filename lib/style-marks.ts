// The one machine check for docs/STYLE.md section 1, "Ellipses and dashes":
// use them the way a good human writer does, now and then, never as a habit;
// none in titles, headings or page descriptions; ranges take an en dash.
// Every text checker AND the content write door (lib/content/write.ts) call this instead of keeping
// their own copy of the rule. If the rule in STYLE.md changes, change it here and nowhere else.
// (Moved from scripts/lib/style-marks.ts 12/9 so the app can use it; that file re-exports this one.)

const ELLIPSIS = /\.\.\.|…/g
const EM_DASH = /—/g
// A spaced hyphen between words ("word - word") is a keyboard dash and counts as one (owner 12/9).
// Real hyphens ("well-known") have no spaces; a list bullet at the start of a line has nothing before it.
const SPACED_HYPHEN = /(?<=\S)[ \u00A0]-[ \u00A0](?=\S)/g
const EN_OUTSIDE_RANGE = /(?<![0-9])–|–(?![0-9])/ // "1994–95" is fine; "word – word" is not

function count(t: string): number {
  return (t.match(ELLIPSIS) || []).length + (t.match(EM_DASH) || []).length + (t.match(SPACED_HYPHEN) || []).length
}

/**
 * Problems with ellipses and dashes, as short messages (empty when fine).
 * kind 'title' covers titles, headings, buttons and page descriptions: none at all.
 * kind 'reading' covers body text. Paragraphs split on blank lines or </p>.
 * Habit = three or more in one paragraph, or one in every paragraph of a text with three or more.
 */
export function markProblems(text: string, kind: 'reading' | 'title' = 'reading'): string[] {
  const p: string[] = []
  if (EN_OUTSIDE_RANGE.test(text)) p.push('en dash outside a number range')
  if (kind === 'title') {
    if (count(text) > 0) p.push('ellipsis or dash in a title or description')
    return p
  }
  const paras = text.split(/\n\s*\n|<\/p>/i).map(s => s.trim()).filter(Boolean)
  const per = paras.map(count)
  if (per.some(n => n >= 3)) p.push('ellipses or dashes as a habit (3+ in one paragraph)')
  else if (paras.length >= 3 && per.every(n => n >= 1)) p.push('ellipses or dashes as a habit (one in every paragraph)')
  return p
}

// Bios (docs/STYLE.md section 5, owner 12/10, design review #33): the page shows the first paragraph
// as the lead at the top and the rest under "More about <name>" several screens later; readers also
// jump there from the tabs. So the second paragraph opens with its own subject, never a word that
// points back into the lead ("That tension...", "This...", "So...", "Then came..."). He/She are fine:
// the heading names the person.
const POINTS_BACK = /^(That|This|These|Those|It|Its|Which|So|But|And|Still|Then|There|Here|Both|Such|The same)\b/
export function seamProblems(bio: string): string[] {
  const paras = bio.split(/\n\s*\n|<\/p>/i).map(s => s.replace(/<[^>]+>/g, '').trim()).filter(Boolean)
  const w = paras[1]?.match(POINTS_BACK)
  return w ? [`second paragraph opens with "${w[1]}", pointing back to the lead; it is read on its own, screens later`] : []
}
