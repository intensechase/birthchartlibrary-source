import { useState } from 'react'
import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { withAdminAuth } from '@/lib/ssr'
import { query } from '@/lib/db'
import DashboardLayout from '@/components/DashboardLayout'
import AdminBreadcrumb from '@/components/AdminBreadcrumb'

interface CelebRequest { id: string; name: string; status: string; date: string }

export const getServerSideProps: GetServerSideProps<{ requests: CelebRequest[] }> = withAdminAuth(async () => ({
  props: {
    requests: await query<CelebRequest>(
      `SELECT id, name, coalesce(status, 'pending') AS status, to_char(created_at AT TIME ZONE 'America/Boise', 'FMMon FMDD, YYYY') AS date
         FROM celebrity_requests ORDER BY created_at DESC`),
  },
}))

const BTN = 'btn-outline text-sm py-2 px-4 disabled:opacity-50'

export default function AdminRequestsPage({ requests }: { requests: CelebRequest[] }) {
  const [rows, setRows] = useState(requests)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const waiting = rows.filter(r => r.status === 'pending'), settled = rows.filter(r => r.status !== 'pending')

  async function settle(id: string, status: string) {
    setBusy(id); setError('')
    try {
      const r = await fetch(`/api/admin/requests/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
      if (!r.ok) throw new Error(String(r.status))
      setRows(all => all.map(x => (x.id === id ? { ...x, status } : x)))
    } catch { setError('That did not save. Reload the page and try again.') } finally { setBusy(null) }
  }

  return (
    <DashboardLayout>
      <Head>
        <title>Requests | Admin | Birth Chart Library</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <main className="max-w-3xl mx-auto px-4 py-10">
        <AdminBreadcrumb crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Requests' }]} />
        <h1 className="font-display text-3xl tracking-wide mb-2">Requests</h1>
        <p className="text-slate-500 mb-8">People readers have asked us to add. Settling one takes it off your front desk, and you can always put it back. The reader isn&apos;t told.</p>
        <p role="alert" className={error ? 'mb-4 text-red-500' : 'sr-only'}>{error}</p>

        <h2 className="font-semibold text-lg mb-3">Waiting ({waiting.length})</h2>
        {waiting.length ? (
          <ul className="space-y-3 mb-10">
            {waiting.map(r => (
              <li key={r.id} className="card">
                <p className="font-semibold break-words">{r.name}</p>
                <p className="text-sm text-slate-500 mb-4">Asked {r.date}. <Link className="underline" href={`/search?q=${encodeURIComponent(r.name)}`}>Search the library</Link></p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={BTN} disabled={busy === r.id} onClick={() => settle(r.id, 'added')}>In the library</button>
                  <button type="button" className={BTN} disabled={busy === r.id} onClick={() => settle(r.id, 'declined')}>Not adding</button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="card mb-10">Nothing is waiting.</p>}

        {settled.length ? (
          <>
            <h2 className="font-semibold text-lg mb-3">Settled ({settled.length})</h2>
            <ul className="space-y-3">
              {settled.map(r => (
                <li key={r.id} className="card flex items-center justify-between gap-4">
                  <div className="min-w-0"><p className="break-words">{r.name}</p><p className="text-sm text-slate-500">{r.status === 'added' ? 'In the library' : 'Not adding'}. Asked {r.date}.</p></div>
                  <button type="button" className={`${BTN} shrink-0`} disabled={busy === r.id} onClick={() => settle(r.id, 'pending')}>Put back</button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </main>
    </DashboardLayout>
  )
}
