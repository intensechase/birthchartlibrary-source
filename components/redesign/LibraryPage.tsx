import { useState } from 'react'
import { librarySize } from '@/lib/count-label'
import { boxSize, LIBRARY_BOXES } from '@/lib/library-boxes'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import Icon from '@/components/Icon'
import type { HomePerson, HomeShelf } from '@/lib/redesign/home-view'
import type { FeaturedCeleb } from '@/lib/celebrities'
import { ELEMENT_OF, signIcon, SIGN_NAMES } from '@/lib/redesign/astro'
import { Face, PersonCard } from './HomePage'
import LibrarySearch from './LibrarySearch'
import AdSlot from './AdSlot'

// The library front page (stage 'library'): find someone first, then ways to
// browse (shelves, Sun signs), who has a birthday this week, the most read
// charts, and the full filter tool for anyone who wants to dig.
const CelebrityFilters = dynamic(() => import('@/components/CelebrityFilters'), { ssr: false })
const CelebrityRequestForm = dynamic(() => import('@/components/CelebrityRequestForm'))
const cleanName = (n: string) => n.replace(/\s*\([^)]*\)/g, '').trim()

export interface LibraryView {
  total: number
  charts: number // open charts without a written profile
  shelves: HomeShelf[]
  boxes: Record<string, { count: number; faces: { name: string; slug?: string; photo?: string }[] }> // empty until the boxes are filled: then the shelves show as before
  week: HomePerson[]
  weekLabel: string
  popular: FeaturedCeleb[]
}

const down = (n: number, to: number) => (Math.floor(n / to) * to).toLocaleString('en-US')

export default function LibraryPage({ view }: { view: LibraryView }) {
  // The big library's wording (owner 12/30) waits until it is open to more than the first hundred.
  const big = view.charts > 1000
  const [all, setAll] = useState(false)
  const boxes = LIBRARY_BOXES.filter(b => view.boxes[b.key]?.count)
  return (
    <div className="wrap wide hm lib">
      <div className="open">
        <h1>Celebrity birth charts</h1>
        <p className="sub">{big
          ? `More than ${librarySize(view.total + view.charts)} birth charts, each with its source. Over ${down(view.total, 100)} include a written profile. Search by name or birthday.`
          : `${view.total.toLocaleString('en-US')} celebrity birth charts, each with a sourced birth date and a written reading. Find someone, or browse.`}</p>
        <LibrarySearch />
      </div>

      <section className="band" aria-labelledby="shelves-h">
        <h2 id="shelves-h">Browse by what they do</h2>
        <div className={boxes.length ? 'shelves by4' : 'shelves'}>
          {boxes.map(b => (
            <Link key={b.key} className="shelf" href={`/celebrity-birth-charts/category/${b.key}`} hidden={!b.front && !all}>
              <span className="faces">{view.boxes[b.key].faces.map(p => <Face key={p.name} name={p.name} slug={p.slug} src={p.photo} size={34} />)}</span>
              <span><b>{b.title}</b><small>{boxSize(view.boxes[b.key].count)}+ charts</small></span>
            </Link>
          ))}
          {boxes.length ? null : view.shelves.map(s => (
            <Link key={s.title} className="shelf" href={s.href}>
              <span className="faces">{s.faces.map(p => <Face key={p.slug} name={p.name} slug={p.slug} size={34} />)}</span>
              <span><b>{s.title}</b><small>{s.count} {big ? 'profiles' : 'charts'}</small></span>
            </Link>
          ))}
        </div>
        {boxes.some(b => !b.front) ? <button type="button" className="ask" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'More: royalty, internet, food, and others'}</button> : null}
      </section>

      <section className="band" aria-labelledby="signs-h">
        <h2 id="signs-h">Browse by Sun sign</h2>
        <div className="signgrid">
          {SIGN_NAMES.map(s => (
            <Link key={s} className="signtile" href={`/celebrity-birth-charts/sign/${s.toLowerCase()}`}>
              <span className={`el-${ELEMENT_OF[s]}`}><Icon name={signIcon(s)} size={22} /></span>{s}
            </Link>
          ))}
        </div>
      </section>

      {view.week.length ? (
        <section className="band" aria-labelledby="week-h">
          <div className="bandhead"><h2 id="week-h">Birthdays this week</h2><Link className="more" href="/born-today">Born today</Link></div>
          <p className="lede">Charts with birthdays from {view.weekLabel}.</p>
          <div className="wkrow">{view.week.map(p => <PersonCard key={p.slug} p={p} />)}</div>
        </section>
      ) : null}

      <AdSlot label="Ad 1: between sections" />

      <section className="band" aria-labelledby="pop-h">
        <h2 id="pop-h">Most read</h2>
        <ul className="popgrid">
          {view.popular.map(c => (
            <li key={c.slug}>
              <Link href={`/celebrity-birth-charts/${c.slug}`}>
                <Face name={cleanName(c.name)} slug={c.slug} sign={c.sun_sign ?? undefined} size={56} />
                <span><b>{cleanName(c.name)}</b>{c.sun_sign ? <small>{c.sun_sign} Sun</small> : null}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="band" aria-labelledby="all-h">
        <h2 id="all-h">{big ? 'Filter the written profiles' : 'Filter the whole library'}</h2>
        <p className="lede">By Sun, Moon and Rising sign, by what they do, or by how well the birth time is sourced.</p>
        <div className="filters"><CelebrityFilters /></div>
      </section>

      <section className="band"><CelebrityRequestForm /></section>
    </div>
  )
}
