// SERVER ONLY. The Saturn return calculator's writing: one text per return (first, second, third) and one per sign.
// site_texts kind 'saturn-return'. In dev, BCL_SATURN_DRAFTS=<file.json> shows a draft set instead.
import { siteTexts } from '@/lib/content/site-texts'

export async function saturnTexts(): Promise<Record<string, string>> {
  if (process.env.NODE_ENV !== 'production' && process.env.BCL_SATURN_DRAFTS) {
    const fs = await import('fs')
    return JSON.parse(fs.readFileSync(process.env.BCL_SATURN_DRAFTS, 'utf8')) as Record<string, string>
  }
  return Object.fromEntries(await siteTexts<string>('saturn-return'))
}
