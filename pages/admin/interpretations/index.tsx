import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { withAdminAuth } from '@/lib/ssr'
// Only listTexts (used in getServerSideProps, which Next strips from the browser bundle) and types come from
// admin-list: any other value imported here would pull the database module into the browser (live crash 12/11).
import { listTexts, type ListResult, type ListRow, type Filters } from '@/lib/content/admin-list'
import DashboardLayout from '@/components/DashboardLayout'
import AdminBreadcrumb from '@/components/AdminBreadcrumb'

// Reading texts list (phase 2 step 7C, 12/11; plan docs/site/2026-12-11-step7-editor-plan.md). Types and their counts
// come from the database; filters offer only values that exist for the chosen type; search looks in every text
// column ("find every 'The catch is'"). No "add" button: the editor edits text only (owner 12/9); rows come from
// checked scripts.

type Props = ListResult

export const getServerSideProps: GetServerSideProps<Props> = withAdminAuth<Props>(async (context) => ({
  props: await listTexts(context.query),
}))

function keyLabel(r: ListRow) {
  return [r.planet, r.sign, r.house ? `house ${r.house}` : null, r.aspect_planet, r.aspect_type, r.pair_sign, r.field]
    .filter(Boolean).join(' · ') || r.type.replace(/_/g, ' ')
}

// A short piece of the text: around the search words if there are any, else the opening.
function snippet(r: ListRow, q: string) {
  const texts = [r.description, r.you_text, r.hook, r.title].filter((t): t is string => !!t)
  if (q) {
    for (const t of texts) {
      const i = t.toLowerCase().indexOf(q.toLowerCase())
      if (i >= 0) return (i > 60 ? '…' : '') + t.slice(Math.max(0, i - 60), i + q.length + 80) + (i + q.length + 80 < t.length ? '…' : '')
    }
  }
  const t = texts[0] ?? ''
  return t.length > 140 ? t.slice(0, 140) + '…' : t
}

export default function AdminInterpretations({ rows, total, page, f, types, options, perPage }: Props) {
  const totalPages = Math.ceil(total / perPage)
  const link = (over: Partial<Filters & { page: number }>) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...f, page: 1, ...over })) if (v && !(k === 'page' && v === 1)) p.set(k, String(v))
    return `/admin/interpretations?${p.toString()}`
  }
  const nowhereType = types.find(t => t.type === f.type)?.nowhere
  const select = (name: keyof Filters, label: string, values: (string | number)[]) => values.length > 0 && (
    <label className="text-xs text-slate-600 flex flex-col gap-1">
      {label}
      <select name={name} defaultValue={f[name]} onChange={e => e.currentTarget.form?.requestSubmit()}
        className="border border-slate-200 rounded-lg px-2 py-1.5 text-sm bg-white">
        <option value="">Any</option>
        {values.map(v => <option key={v} value={String(v)}>{String(v).replace(/_/g, ' ')}</option>)}
      </select>
    </label>
  )

  return (
    <DashboardLayout>
      <Head>
        <title>Interpretations: Admin</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <AdminBreadcrumb crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Interpretations' }]} className="mb-4" />
        <h1 className="text-2xl font-bold mb-4">Reading texts</h1>

        <div className="flex flex-wrap gap-2 mb-5">
          {[{ type: 'all', n: types.reduce((a, t) => a + t.n, 0), nowhere: false }, ...types].map(t => (
            <Link key={t.type} href={`/admin/interpretations?type=${t.type}${f.q ? `&q=${encodeURIComponent(f.q)}` : ''}`}
              title={t.nowhere ? 'Not shown on any page right now' : undefined}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${f.type === t.type
                ? 'bg-slate-800 text-white border-slate-800'
                : t.nowhere ? 'bg-white text-slate-400 border-dashed border-slate-300 hover:border-slate-400'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}>
              {t.type === 'all' ? 'All types' : t.type.replace(/_/g, ' ')} <span className="opacity-60">{t.n}</span>
            </Link>
          ))}
        </div>

        <form method="get" action="/admin/interpretations" className="flex flex-wrap items-end gap-3 mb-4">
          <input type="hidden" name="type" value={f.type} />
          <label className="text-xs text-slate-600 flex flex-col gap-1 grow min-w-[220px]">
            Search the words
            <input name="q" defaultValue={f.q} placeholder='e.g. The catch is'
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm" />
          </label>
          {select('planet', 'Planet', options.planet)}
          {select('sign', 'Sign', options.sign)}
          {select('house', 'House', options.house)}
          {select('aspect', 'Aspect', options.aspect)}
          <button type="submit" className="btn-primary text-sm px-4 py-1.5">Search</button>
          {(f.q || f.planet || f.sign || f.house || f.aspect) && (
            <Link href={`/admin/interpretations?type=${f.type}`} className="text-sm text-slate-500 hover:text-slate-800 py-1.5">Clear</Link>
          )}
        </form>

        {nowhereType && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
            Nothing on the site reads this type right now (12/11), so editing these rows changes nothing a reader sees.
          </p>
        )}
        <p className="text-xs text-slate-500 mb-3">{total} {total === 1 ? 'text' : 'texts'}{f.q ? ` containing “${f.q}”` : ''}</p>

        {rows.length === 0 ? (
          <p className="text-slate-400 text-center py-12">Nothing matches.</p>
        ) : (
          <ul className="space-y-2">
            {rows.map(r => (
              <li key={r.id}>
                <Link href={`/admin/interpretations/${r.id}`} className="card block p-3 hover:border-slate-400 transition-colors">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold text-slate-800">{keyLabel(r)}</span>
                    <span className="flex gap-1 text-[11px]">
                      {f.type === 'all' && <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white">{r.type.replace(/_/g, ' ')}</span>}
                      {r.description && <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">Library</span>}
                      {r.you_text && <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">You</span>}
                      {r.hook && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">Hook</span>}
                      {r.title && <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">Title</span>}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-1">{snippet(r, f.q)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-8 text-sm">
            {page > 1 && <Link href={link({ page: page - 1 })} className="px-3 py-1 border border-slate-200 rounded">Prev</Link>}
            <span className="text-slate-500">Page {page} of {totalPages}</span>
            {page < totalPages && <Link href={link({ page: page + 1 })} className="px-3 py-1 border border-slate-200 rounded">Next</Link>}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
