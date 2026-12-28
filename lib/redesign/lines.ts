// SERVER ONLY. The meaning sentences behind the chart page's code-built lines (plan
// docs/notes/PLAN-chart-page-lines.md, 12/16). Code states the facts ("Venus rules your 3rd house and
// sits in your 2nd"); the sentence that says what that means is writing, so it lives in the database
// (site_texts kind 'chart_line'), never in code (AGPL: code is public, writing is not).
//
// Keys, each body { you, they }: line.ruler.<house>.<house>, line.share.<member>.<lead|middle|one|missing|tilt>,
// line.strong.<planet>.<sign>, line.weak.<planet>.<sign>, line.angle.<planet>.<asc|mc>, line.phase.<phase>,
// line.retro.<personal|outer|none>, line.stellium.<sign>, line.aspect.<planet>.<type>.<planet>, line.kite.gift.<element|mixed> +
// line.kite.tip.<planet> (joined into one note). "they" may hold {name} and {name's}.
//
// No sentence yet = the fact line stands alone (it is written to read fine that way).
// In `next dev` a local drafts file replaces the database: C:\Projects\_private\bcl-drafts\lines.json,
// same keys. It is read on every build so edits show on refresh.
import { siteTexts } from '@/lib/content/site-texts'

// youNote/theyNote: the one-line version for What stands out and the chart ruler card (a full card sentence is too long there).
export interface LineBody { you?: string; they?: string; youNote?: string; theyNote?: string }
export interface Lines {
  /** The sentence for a key, in the reader's voice ("you") or third person with the name filled in. */
  get(key: string): string | null
  /** The one-line note for a key, same voice rules (What stands out). */
  note(key: string): string | null
  /** Every key asked for while building a view (the gap report reads it). */
  asked: Set<string>
  /** Where the sentences came from: 'db', 'drafts' or 'none'. */
  source: 'db' | 'drafts' | 'none'
}

const possessive = (name: string) => (name.endsWith('s') ? name + '’' : name + '’s')

export async function loadLineBodies(): Promise<{ map: Map<string, LineBody>; source: Lines['source'] }> {
  if (process.env.NODE_ENV === 'development' || process.env.BCL_LINE_DRAFTS) {
    const fs = await import('fs'), path = await import('path')
    const file = process.env.BCL_LINE_DRAFTS || path.join(process.cwd(), '..', '_private', 'bcl-drafts', 'lines.json')
    if (fs.existsSync(file)) {
      try {
        const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, LineBody | string>
        const map = new Map<string, LineBody>()
        for (const [k, v] of Object.entries(raw)) if (k.startsWith('line.') && v && typeof v === 'object') map.set(k, v)
        return { map, source: 'drafts' }
      } catch (e) { console.error('[lines] bad drafts JSON', e) }
    }
  }
  try {
    return { map: await siteTexts<LineBody>('chart_line'), source: 'db' }
  } catch {
    return { map: new Map(), source: 'none' } // none written yet: every line is the plain fact
  }
}

export async function chartLines(opts: { you?: boolean; name: string }): Promise<Lines> {
  const { map, source } = await loadLineBodies()
  const asked = new Set<string>()
  const fill = (t: string | undefined) => (!t ? null : opts.you ? t : t.replace(/\{name's\}/g, possessive(opts.name)).replace(/\{name\}/g, opts.name))
  return {
    asked, source,
    get(key) { asked.add(key); const b = map.get(key); return fill(opts.you ? b?.you : b?.they) },
    note(key) { asked.add(key); const b = map.get(key); return fill(opts.you ? b?.youNote : b?.theyNote) },
  }
}
