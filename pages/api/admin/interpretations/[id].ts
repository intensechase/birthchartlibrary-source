import { adminIdHandler } from '@/lib/apiHandler'
import { saveText, publish, checkEdit, readEditFields } from '@/lib/content/write'

// Text-only edits through the one write door (lib/content/write.ts): STYLE checks + word checks (only problems the
// edit adds), stale-save guard, history (0021 trigger), then rebuild + Cloudflare purge of the pages that show it.
// Owner 12/9: the editor edits text only. Keys can't change here and rows can't be deleted;
// new or removed rows go through a checked script.
//
// PATCH body: { fields: { <any of title, description, keywords, you_text, hook> }, loaded_at, check? }
// Only the fields sent are touched (step 7B, 12/11): a row with no library text can save its "you" text.
// check: true -> { problems, warnings } and nothing is saved.
export default adminIdHandler({
  async patch(req, res, id) {
    const fields = readEditFields(req.body)
    if (typeof fields === 'string') return res.status(400).json({ error: fields })
    if (req.body?.check === true) {
      const c = await checkEdit(id, fields)
      if (!c) return res.status(404).json({ error: 'Not found' })
      return res.status(200).json(c)
    }
    const loadedAt = typeof req.body?.loaded_at === 'string' ? req.body.loaded_at : null
    const r = await saveText(id, fields, loadedAt)
    if (!r.ok) return res.status(r.status).json({ error: r.problems.join(' · '), problems: r.problems })
    const { purged } = await publish(res, r.paths)
    return res.status(200).json({ success: true, changed: r.changed, pages: r.paths, purged, updated_at: r.updatedAt })
  },
})
