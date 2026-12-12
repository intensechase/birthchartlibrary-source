import type { NextApiRequest, NextApiResponse } from 'next'
import { query } from '@/lib/db'
import { adminHandler } from '@/lib/apiHandler'

export default adminHandler(async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method === 'GET') {
    const type = req.query.type as string
    if (!type) return res.status(400).json({ error: 'Type filter is required' })

    const rows = await query(
      'SELECT id, type, planet, sign, house, title, description FROM interpretations WHERE type = $1 ORDER BY planet ASC, sign ASC, house ASC LIMIT 50',
      [type]
    )
    return res.status(200).json(rows)
  }

  // No POST: the editor edits text only (owner 12/9); new rows come from a checked script.

  return res.status(405).json({ error: 'Method not allowed' })
})
