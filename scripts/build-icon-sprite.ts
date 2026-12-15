// Writes public/icons.svg from lib/icons/paths.ts.
// Run after changing an icon: npx tsx scripts/build-icon-sprite.ts
// Ids are lowercase on purpose: middleware lowercases URLs, and the sprite is
// referenced as /icons.svg#name.
import { writeFileSync } from 'fs'
import { join } from 'path'
import { ICONS, type IconDef } from '../lib/icons/paths'

function symbol(name: string, def: IconDef): string {
  // Stroke colour and width are left to the <svg> that uses the symbol, so one
  // sprite serves every size and colour.
  let inner = `<path d="${def.d}"/>`
  if (def.fill) inner += `<path d="${def.fill}" fill="currentColor" stroke="none"/>`
  if (def.scale) {
    const s = def.scale
    const t = (12 * (1 - s)).toFixed(3)
    inner = `<g transform="translate(${t} ${t}) scale(${s})">${inner}</g>`
  }
  return `<symbol id="${name}" viewBox="0 0 24 24">${inner}</symbol>`
}

const body = Object.entries(ICONS)
  .map(([name, def]) => symbol(name, def as IconDef))
  .join('\n')

const svg = `<svg xmlns="http://www.w3.org/2000/svg">\n${body}\n</svg>\n`
const out = join(__dirname, '..', 'public', 'icons.svg')
writeFileSync(out, svg)
console.log(`wrote ${Object.keys(ICONS).length} icons, ${svg.length} bytes, to public/icons.svg`)
