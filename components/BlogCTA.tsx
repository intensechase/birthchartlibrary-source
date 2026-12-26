'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Props {
  slug: string
  // Redesign look: one next card, same states.
  rd?: boolean
}

export default function BlogCTA({ slug, rd }: Props) {
  const [state, setState] = useState<'loading' | 'guest' | 'no-chart' | 'has-chart'>('loading')

  useEffect(() => {
    async function check() {
      try {
        const res = await fetch('/api/account/status')
        if (!res.ok) { setState('guest'); return }
        const data = await res.json()
        if (!data.loggedIn) setState('guest')
        else if (data.hasChart) setState('has-chart')
        else setState('no-chart')
      } catch {
        setState('guest')
      }
    }
    check()
  }, [])

  if (state === 'loading') return null

  if (rd) {
    const c = state === 'has-chart'
      ? { href: '/account', title: 'See how this applies to you', sub: 'Open your chart and find it in your own placements.' }
      : state === 'no-chart'
        ? { href: '/birth-chart', title: 'Make your birth chart', sub: 'Free, and read in plain words.' }
        : { href: `/birth-chart?ref=blog-${slug}`, title: 'Your free birth chart', sub: 'See what the planets were doing when you were born.' }
    return <div className="nexts cta"><Link className="nx" href={c.href}><b>{c.title}</b><small>{c.sub}</small></Link></div>
  }

  if (state === 'has-chart') {
    return (
      <div className="mt-12 p-6 bg-slate-50 border border-slate-200 rounded-xl text-center">
        <p className="font-display text-xl tracking-wide mb-2">See how this applies to you</p>
        <p className="text-slate-500 text-sm mb-4">Open your chart and find it in your own placements.</p>
        <Link href="/account" className="btn-primary">Open your chart</Link>
      </div>
    )
  }

  if (state === 'no-chart') {
    return (
      <div className="mt-12 p-6 bg-slate-50 border border-slate-200 rounded-xl text-center">
        <p className="font-display text-xl tracking-wide mb-2">Ready to see your chart?</p>
        <p className="text-slate-500 text-sm mb-4">Make your free birth chart and see where this shows up in it.</p>
        <Link href="/birth-chart" className="btn-primary">Create your birth chart</Link>
      </div>
    )
  }

  // Guest
  return (
    <div className="mt-12 p-6 bg-slate-50 border border-slate-200 rounded-xl text-center">
      <p className="font-display text-xl tracking-wide mb-2">Ready to see your chart?</p>
      <p className="text-slate-500 text-sm mb-4">Generate your free birth chart and discover what the planets reveal about you.</p>
      <Link href={`/birth-chart?ref=blog-${slug}`} className="btn-primary">Create your free chart</Link>
    </div>
  )
}
