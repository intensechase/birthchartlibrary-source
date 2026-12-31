import { adminIdHandler } from '@/lib/apiHandler'
import { queryOne } from '@/lib/db'

// Settles a reader's "ask us to add" request (owner 12/30). Nothing is deleted, so any choice can be undone.
export const REQUEST_STATUSES = ['pending', 'added', 'declined']

export default adminIdHandler({
  patch: async (req, res, id) => {
    const status = req.body?.status
    if (!REQUEST_STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status' })
    const row = await queryOne<{ id: string }>('UPDATE celebrity_requests SET status = $1 WHERE id = $2 RETURNING id', [status, id])
    return row ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'Not found' })
  },
})
