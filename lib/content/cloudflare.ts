import * as Sentry from '@sentry/nextjs'

// Purge specific BCL URLs from Cloudflare's cache, best effort.
// Key: CLOUDFLARE_API_TOKEN in /root/secrets/bcl.env (12/9): Cache Purge on birthchartlibrary.com only,
// limited to the Helsinki server's addresses. Separate from the GitHub deploy key (which purges everything).
// Never throws: a failed purge must not undo a saved edit. The page is still rebuilt (revalidate) and
// Cloudflare drops its copy within a day anyway (Cache Rule 7).

const ZONE_ID = '22b5992fe0b903e3768e7b8c71075562' // birthchartlibrary.com
const BASE = 'https://birthchartlibrary.com'
const BATCH = 30 // Cloudflare's limit per purge request

export async function purgeUrls(paths: string[]): Promise<{ purged: number; ok: boolean }> {
  const token = process.env.CLOUDFLARE_API_TOKEN
  const urls = [...new Set(paths)].map(p => (p.startsWith('http') ? p : BASE + p))
  if (!token || urls.length === 0) return { purged: 0, ok: !token ? false : true }
  let ok = true
  for (let i = 0; i < urls.length; i += BATCH) {
    try {
      const r = await fetch(`https://api.cloudflare.com/client/v4/zones/${ZONE_ID}/purge_cache`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: urls.slice(i, i + BATCH) }),
      })
      const j = (await r.json().catch(() => ({}))) as { success?: boolean }
      if (!j.success) throw new Error(`Cloudflare purge HTTP ${r.status}`)
    } catch (err) {
      ok = false
      Sentry.captureException(err, { tags: { component: 'cf-purge' } })
    }
  }
  return { purged: ok ? urls.length : 0, ok }
}
