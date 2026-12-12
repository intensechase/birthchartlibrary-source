import type { GetServerSideProps } from 'next'
import { useState } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { withAdminAuth } from '@/lib/ssr'
import { query, queryOne } from '@/lib/db'
import { usedOn, type UsedOn } from '@/lib/content/write'
import DashboardLayout from '@/components/DashboardLayout'
import AdminBreadcrumb from '@/components/AdminBreadcrumb'

// Text-only editor (owner 12/9; step 7B 12/11, plan docs/site/2026-12-11-step7-editor-plan.md). Shows every text
// the row has: the library text and the "you" text side by side, plus hook, title and keywords where the row uses
// them. Save sends only what changed, through the write door (lib/content/write.ts): STYLE + word checks (only
// problems an edit adds), stale-save guard, history, rebuild + purge. Keys are fixed; rows are added/removed by script.
// Desktop first (owner 12/11: no phone editing); a narrow screen stacks the boxes.

interface Row {
  id: string; type: string; planet: string | null; sign: string | null; house: number | null
  aspect_planet: string | null; aspect_type: string | null; pair_sign: string | null; field: string | null
  title: string | null; description: string | null; keywords: string[] | null
  you_text: string | null; hook: string | null; updated_at: string | null
}
// One past version from interpretation_history (the whole old row is kept; only the text fields are read here).
interface Version { changed_at: string; title: string | null; description: string | null; keywords: string[] | null; you_text: string | null; hook: string | null }
interface Props { row: Row; used: UsedOn; history: Version[] }

type Box = 'title' | 'description' | 'keywords' | 'you_text' | 'hook'
type Values = Record<Box, string>

const BOXES: { key: Box; label: string; help: string; long: boolean }[] = [
  { key: 'title', label: 'Title', help: '', long: false },
  { key: 'description', label: 'Library text', help: 'Third person. Interpretation and celebrity pages.', long: true },
  { key: 'you_text', label: '“You” text', help: 'The reader’s own chart.', long: true },
  { key: 'hook', label: 'Hook', help: 'The short opener on the reader’s own chart.', long: false },
  { key: 'keywords', label: 'Keywords', help: 'Comma-separated.', long: false },
]

export const getServerSideProps: GetServerSideProps<Props> = withAdminAuth<Props>(async (context) => {
  const row = await queryOne<Row>(
    `SELECT id, type, planet, sign, house, aspect_planet, aspect_type, pair_sign, field,
            title, description, keywords, you_text, hook, updated_at::text AS updated_at
       FROM interpretations WHERE id = $1`,
    [context.params?.id]
  )
  if (!row) return { notFound: true }
  const history = await query<Version>(
    `SELECT to_char(changed_at AT TIME ZONE 'America/Boise', 'Mon DD, YYYY HH12:MI am') AS changed_at,
            old_row->>'title' AS title, old_row->>'description' AS description,
            CASE WHEN jsonb_typeof(old_row->'keywords') = 'array'
                 THEN ARRAY(SELECT jsonb_array_elements_text(old_row->'keywords')) END AS keywords,
            old_row->>'you_text' AS you_text, old_row->>'hook' AS hook
       FROM interpretation_history WHERE interpretation_id = $1 AND action = 'update'
      ORDER BY interpretation_history.changed_at DESC LIMIT 30`,
    [row.id])
  return { props: { row, used: usedOn(row), history } }
})

function keyLabel(r: Row) {
  return [r.type.replace(/_/g, ' '), r.planet, r.sign, r.house ? `house ${r.house}` : null, r.aspect_planet, r.aspect_type,
    r.pair_sign, r.field].filter(Boolean).join(' · ')
}
const valuesOf = (r: Pick<Row, Box>): Values => ({
  title: r.title ?? '', description: r.description ?? '', you_text: r.you_text ?? '', hook: r.hook ?? '',
  keywords: r.keywords?.join(', ') ?? '',
})
const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0)
const kwList = (t: string) => t.split(',').map(k => k.trim()).filter(Boolean)

export default function EditInterpretation({ row, used, history }: Props) {
  // Only the boxes this row uses (a sign-on-a-house row has a "you" text and no library text).
  const shown = BOXES.filter(b => valuesOf(row)[b.key].trim())
  const [saved, setSaved] = useState<Values>(valuesOf(row))
  const [form, setForm] = useState<Values>(valuesOf(row))
  const [loadedAt, setLoadedAt] = useState(row.updated_at)
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<string[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [notice, setNotice] = useState('')

  const changed = shown.filter(b => (b.key === 'keywords'
    ? kwList(form.keywords).join(',') !== kwList(saved.keywords).join(',')
    : form[b.key] !== saved[b.key])).map(b => b.key)

  // Only the boxes that changed are sent, so an untouched (or empty) one is never rewritten.
  function fieldsToSend() {
    const f: Record<string, unknown> = {}
    for (const k of changed) f[k] = k === 'keywords' ? kwList(form.keywords) : k === 'title' ? (form.title.trim() || null) : form[k]
    return f
  }

  async function send(check: boolean) {
    setBusy(true); setProblems([]); setWarnings([]); setNotice('')
    try {
      const res = await fetch(`/api/admin/interpretations/${row.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: fieldsToSend(), loaded_at: loadedAt, check }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) { setProblems(j.problems || [j.error || `Failed (${res.status})`]); return }
      if (check) {
        setProblems(j.problems ?? []); setWarnings(j.warnings ?? [])
        if (!j.problems?.length) setNotice(j.warnings?.length ? 'No problems. Warnings are for a second look only.' : 'No problems.')
        return
      }
      // The next save must compare against the version just written.
      if (j.updated_at) setLoadedAt(j.updated_at)
      setSaved({ ...form })
      if (!j.changed) { setNotice('No changes to save.'); return }
      setNotice(`Saved. ${j.pages.length ? `Refreshed ${j.pages.length} page(s)${j.purged ? '' : ' (Cloudflare purge failed: live within a day)'}.` : ''}`)
    } finally {
      setBusy(false)
    }
  }

  // Restore = put an old version back into the boxes; Check and Save as usual (the restore goes into history too).
  function restore(v: Version) {
    // A box that was empty then (e.g. before the "you" texts existed, 12/9) isn't part of that version: left as is.
    setForm({ ...form, ...Object.fromEntries(shown.filter(b => valuesOf(v)[b.key].trim()).map(b => [b.key, valuesOf(v)[b.key]])) })
    setProblems([]); setWarnings([])
    setNotice(`Loaded the version from ${v.changed_at} into the boxes. Check, then Save to restore it.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const differs = (v: Version) => shown.filter(b => valuesOf(v)[b.key].trim() && valuesOf(v)[b.key] !== saved[b.key]).map(b => b.label)

  const sideBySide = shown.some(b => b.key === 'description') && shown.some(b => b.key === 'you_text')
  const box = (b: (typeof BOXES)[number]) => (
    <div key={b.key}>
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <label htmlFor={`f-${b.key}`} className="text-sm font-medium text-slate-700">
          {b.label}
          {changed.includes(b.key) && <span className="ml-2 text-xs font-normal text-amber-700">changed</span>}
        </label>
        {b.long && <span className="text-xs text-slate-500">{words(form[b.key])} words</span>}
      </div>
      {b.long ? (
        <textarea id={`f-${b.key}`} value={form[b.key]} onChange={e => setForm({ ...form, [b.key]: e.target.value })}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm leading-relaxed min-h-[320px]" />
      ) : (
        <input id={`f-${b.key}`} type="text" value={form[b.key]} onChange={e => setForm({ ...form, [b.key]: e.target.value })}
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
      )}
      {b.help && <p className="text-xs text-slate-500 mt-1">{b.help}</p>}
    </div>
  )

  return (
    <DashboardLayout>
      <Head>
        <title>Edit text: Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <AdminBreadcrumb crumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Interpretations', href: `/admin/interpretations?type=${row.type}` },
          { label: row.title || 'Edit' },
        ]} className="mb-4" />

        <h1 className="text-2xl font-bold mb-1">Edit text</h1>
        <p className="text-sm text-slate-500 mb-4">{keyLabel(row)}</p>

        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-6">
          Saving checks the house style and keeps the old version in history. It refuses a new fate, childhood or
          health word, but never blocks a fix to a text that already has one. Library pages refresh at once,
          readers’ own charts within an hour, celebrity pages within 7 days.
        </p>

        <form onSubmit={e => { e.preventDefault(); send(false) }} className="space-y-5">
          {shown.filter(b => b.key === 'title').map(box)}
          <div className={sideBySide ? 'grid gap-5 md:grid-cols-2' : 'space-y-5'}>
            {shown.filter(b => b.key === 'description' || b.key === 'you_text').map(box)}
          </div>
          {shown.filter(b => b.key === 'hook' || b.key === 'keywords').map(box)}

          {problems.length > 0 && (
            <ul className="text-sm text-red-600 list-disc pl-5" role="alert">
              {problems.map(p => <li key={p}>{p}</li>)}
            </ul>
          )}
          {warnings.length > 0 && (
            <ul className="text-sm text-amber-700 list-disc pl-5">
              {warnings.map(w => <li key={w}>{w}</li>)}
            </ul>
          )}
          {notice && <p className="text-sm text-green-700" role="status">{notice}</p>}

          <div className="flex gap-3">
            <button type="button" disabled={busy || !changed.length} onClick={() => send(true)}
              className="text-sm px-6 py-2 rounded-lg border border-slate-300 text-slate-700 disabled:opacity-50">
              Check
            </button>
            <button type="submit" disabled={busy || !changed.length} className="btn-primary text-sm px-6 py-2 disabled:opacity-50">
              {busy ? 'Working…' : changed.length ? `Save ${changed.length === 1 ? 'change' : `${changed.length} changes`}` : 'Nothing changed'}
            </button>
          </div>
        </form>

        <section className="mt-10 text-sm">
          <h2 className="font-semibold text-slate-800 mb-2">Used on</h2>
          {used.pages.length > 0 && (
            <>
              <p className="text-slate-600 mb-1">Rebuilt as soon as the library text is saved:</p>
              <ul className="list-disc pl-5 mb-2">
                {used.pages.map(p => <li key={p}><Link href={p} target="_blank" className="text-indigo-600 hover:underline">{p}</Link></li>)}
              </ul>
            </>
          )}
          {used.elsewhere.length > 0 && (
            <ul className="list-disc pl-5 text-slate-600">
              {used.elsewhere.map(e => <li key={e}>{e}</li>)}
            </ul>
          )}
        </section>

        <section className="mt-10 text-sm">
          <h2 className="font-semibold text-slate-800 mb-1">History</h2>
          <p className="text-xs text-slate-500 mb-2">Earlier versions, newest first (Mountain time). Every save adds one.</p>
          {history.length === 0 ? (
            <p className="text-slate-500">No earlier versions saved yet.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((v, i) => {
                const diff = differs(v)
                return (
                  <li key={i} className="border border-slate-200 rounded-lg px-3 py-2">
                    <details>
                      <summary className="cursor-pointer flex flex-wrap items-baseline gap-x-3">
                        <span className="font-medium text-slate-700">{v.changed_at}</span>
                        <span className="text-xs text-slate-500">
                          {diff.length ? `differs from now in: ${diff.join(', ')}` : 'same as now'}
                        </span>
                      </summary>
                      <div className="mt-2 space-y-2">
                        {shown.filter(b => diff.includes(b.label)).map(b => (
                          <div key={b.key}>
                            <p className="text-xs font-medium text-slate-500">{b.label} then</p>
                            <p className="whitespace-pre-wrap text-slate-700">{valuesOf(v)[b.key]}</p>
                          </div>
                        ))}
                        {diff.length > 0 && (
                          <button type="button" onClick={() => restore(v)}
                            className="text-xs px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:border-slate-500">
                            Restore this version
                          </button>
                        )}
                      </div>
                    </details>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}
