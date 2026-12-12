// SERVER ONLY. The version tag of a celebrity page's card texts: the page puts it in its /api/card-texts URL and the
// API compares it with what it remembers (pages/api/card-texts/[slug].ts). One recipe for both, so they always agree.
// The "famous people with this placement" lists are left out: they are picked at random on every build, so with them
// in, no two builds would ever agree and the API would rebuild on every visit (found in testing 12/11).
import { createHash } from 'crypto'
import type { PageExtras } from './card-texts'

export const versionOf = (texts: PageExtras) =>
  createHash('sha256').update(JSON.stringify(texts, (k, v) => (k === 'people' ? undefined : v))).digest('hex').slice(0, 12)
