/**
 * indexnow.mjs — tell Bing (IndexNow) which pages changed since the last run.
 *
 * Usage:
 *   node scripts/indexnow.mjs --state=/root/.indexnow-bcl-last   (deploy: changed pages only)
 *   node scripts/indexnow.mjs --since=2026-11-01                  (pages with lastmod on/after a date)
 *   node scripts/indexnow.mjs --all                               (every sitemap URL; one-off only)
 *   add --dry-run to list what would be sent without sending.
 *
 * "Changed" = the page's sitemap <lastmod> is on or after the start date. The start date is
 * --since, else the date saved in the --state file by the last successful run, else 7 days ago.
 * URLs without a <lastmod> are only sent with --all. Bing asks for changed URLs only: resending
 * unchanged ones can make it trust the site's pings less (2026-11-30, was: all URLs every deploy).
 */
import { readFileSync, writeFileSync } from 'node:fs'

const HOST = 'birthchartlibrary.com'
const KEY = '084ba9396fbc4e17a04d1de3b599047e'
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
const BATCH_SIZE = 10000
const SITEMAPS = [`https://${HOST}/sitemap.xml`]

const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const ALL = process.argv.includes('--all')
const DRY_RUN = process.argv.includes('--dry-run')
const STATE_FILE = arg('state')
const today = new Date().toISOString().slice(0, 10)

function startDate() {
  const since = arg('since')
  if (since) return since
  if (STATE_FILE) {
    try {
      const saved = readFileSync(STATE_FILE, 'utf8').trim()
      if (/^\d{4}-\d{2}-\d{2}$/.test(saved)) return saved
    } catch { /* first run: no state file yet */ }
  }
  return new Date(Date.now() - 7 * 86400e3).toISOString().slice(0, 10)
}

// Returns [{ loc, lastmod }]. Follows a sitemap index into its child sitemaps.
async function fetchSitemap(url) {
  // Cache-buster: the deploy runs before the Cloudflare purge, so the cached sitemap can be stale.
  // Cloudflare returns 403 to a bare Node fetch (no User-Agent).
  const res = await fetch(`${url}?indexnow=${Date.now()}`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BCL-IndexNow/1.0)' },
  })
  if (!res.ok) { console.warn(`  Skipped ${url} (${res.status})`); return [] }
  const xml = await res.text()
  if (/<sitemapindex/i.test(xml)) {
    const children = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].trim())
    const all = []
    for (const child of children) all.push(...await fetchSitemap(child))
    return all
  }
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => ({
    loc: m[1].match(/<loc>(.*?)<\/loc>/)?.[1]?.trim(),
    lastmod: m[1].match(/<lastmod>(.*?)<\/lastmod>/)?.[1]?.trim().slice(0, 10),
  })).filter(u => u.loc?.startsWith('https://'))
}

async function submitBatch(urls) {
  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: urls }),
    signal: AbortSignal.timeout(30_000),
  })
  return res.status
}

async function main() {
  const since = startDate()
  console.log(`IndexNow → ${HOST} (${ALL ? 'all URLs' : `lastmod on/after ${since}`}${DRY_RUN ? ', dry run' : ''})`)
  const entries = []
  for (const sitemap of SITEMAPS) entries.push(...await fetchSitemap(sitemap))
  const picked = ALL ? entries : entries.filter(u => u.lastmod && u.lastmod >= since)
  const urls = [...new Set(picked.map(u => u.loc))]
  console.log(`  ${entries.length} sitemap URLs, ${urls.length} to send`)
  if (DRY_RUN) { urls.slice(0, 50).forEach(u => console.log(`  ${u}`)); return }

  let ok = true
  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    const batch = urls.slice(i, i + BATCH_SIZE)
    const status = await submitBatch(batch)
    console.log(`  Batch ${i / BATCH_SIZE + 1}: ${batch.length} URLs, HTTP ${status}`)
    if (status !== 200 && status !== 202) ok = false
  }
  // Only move the start date forward when Bing took everything (or nothing needed sending).
  if (ok && STATE_FILE && !arg('since') && !ALL) writeFileSync(STATE_FILE, `${today}\n`)
  if (!ok) process.exitCode = 1
}

main().catch(e => { console.error(e); process.exit(1) })
