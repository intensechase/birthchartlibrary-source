// Which profile / compare / love / blog / compatibility-pair URLs the sitemaps list
// (owner 12/6, "less is more"). Rules and how to add a batch: data/sitemap-keep.json.
import KEEP from '@/data/sitemap-keep.json'

const keep = new Set<string>(KEEP.paths)

/** path like "/blog/some-post" */
export const inSitemapKeep = (path: string): boolean => keep.has(path)
