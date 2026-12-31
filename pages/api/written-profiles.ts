import type { NextApiRequest, NextApiResponse } from 'next'
import { query } from '@/lib/db'
import { apiHandler } from '@/lib/apiHandler'
import { QUALITY_BIO_SQL } from '@/lib/celebrities'
import { libraryOpen } from '@/lib/library-charts'

// For middleware.ts: who has a written profile (all of them public pages), and whether any library charts are open.
export default apiHandler(async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'private, no-store')
  if (!await libraryOpen()) return res.status(200).json({ open: false, slugs: [] })
  const rows = await query<{ slug: string }>(`SELECT slug FROM celebrities WHERE ${QUALITY_BIO_SQL}`)
  return res.status(200).json({ open: true, slugs: rows.map(r => r.slug) })
})
