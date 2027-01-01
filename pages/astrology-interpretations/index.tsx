import type { ReactNode } from 'react'
import type { GetStaticProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { PLANET_KEYS, SIGN_LIST } from '@/lib/constants'
import { opening, shelf, type Openings } from '@/lib/interp-finder'
import { BODY_ICON, BODY_KEYS, BODY_NAME, DISC, ELEMENT_OF, GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import { Disc } from '@/components/redesign/Disc'
import PlacementFinder from '@/components/redesign/PlacementFinder'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import { INTERP_LEAD, INTERP_24, INTERP_STEPS, INTERP_HOW, INTERP_WALK } from '@/lib/redesign/interp-hub'

const coins = (of: string[]) => of.map(n => <Disc key={n} size={28} iconSize={17} disc={
  /^\d+$/.test(n) ? { color: '#C9CFEA', text: n, house: Number(n) } : n in ELEMENT_OF ? { color: GROUP_COLOR[ELEMENT_OF[n]], icon: signIcon(n) } : { color: DISC[n], icon: BODY_ICON[n] ?? 'ascendant' }} />)

/** A step's text, with the phrases that name another page turned into links. */
const linked = (text: string, links: [string, string][] = []) => links.reduce<ReactNode[]>((out, [say, href]) => {
  const rest = out.pop() as string, i = rest.indexOf(say)
  return i < 0 ? [...out, rest] : [...out, rest.slice(0, i), <Link key={href} className="pflink" href={href}>{say}</Link>, rest.slice(i + say.length)]
}, [text])

/** All 288 entries as spines on twelve shelves, one chart's 24 in color. Nothing moves. */
function Shelf() {
  return (
    <figure className="pfshelf">
      <figcaption>Jennifer Lawrence&rsquo;s 24, in color. Every shelf has two: one sign and one house.</figcaption>
      <svg viewBox="0 0 360 352" role="img" aria-label="288 entries on twelve shelves, one shelf for each planet or point. Jennifer Lawrence uses 24 of them, two on each shelf." fontFamily="inherit">
        <text x={155} y={16} textAnchor="middle" fontSize={15} fill="#A3AACB">12 signs</text><text x={291} y={16} textAnchor="middle" fontSize={15} fill="#A3AACB">12 houses</text>
        {shelf().map(({ id, lit }, r) => (
          <g key={id}>
            <text x={0} y={40 + r * 27} fontSize={15} fill={DISC[id]}>{BODY_NAME[id]}</text>
            {lit.map((on, i) => <rect key={i} x={90 + i * 10.8 + (i > 11 ? 10 : 0)} y={24 + r * 27 + (r * 7 + i * 5) % 3} width={9} height={21 - (r * 7 + i * 5) % 3} rx={2} fill={on ? DISC[id] : '#252C58'} />)}
            <path d={`M88 ${46.5 + r * 27}H360`} stroke="#4A5490" strokeWidth={1.5} />
          </g>
        ))}
      </svg>
    </figure>
  )
}

export default function InterpretationsPage({ openings }: { openings: Openings }) {
  return (
    <>
      <Head>
        <title>Astrology Interpretation Library: Every Planet in Every Sign and House</title>
        <meta name="description" content="288 entries, every planet in every sign and house. Your chart uses 24 of them: start with your Sun, your Moon, and your chart ruler." />
      </Head>
      <main className="rdp"><div className="lrn aspage">
        {/* 1/1/2027: the lookup became the picture (owner yes to "what would the pro do"). Copy in lib/redesign/interp-hub.ts. */}
        <LearnHero crumbs={[{ label: 'Learn', href: '/start#path' }, { label: 'Interpretation library' }]} title="Interpretation library"><p>{INTERP_LEAD}</p></LearnHero>
        <PlacementFinder openings={openings} />

        <section className="lsec">
          <h2>Your 24 out of 288</h2>
          <div className="pfsplit">
            <p>{INTERP_24}</p>
            <Shelf />
          </div>
        </section>

        <section className="lsec">
          <h2>What to read first</h2>
          <ol className="isteps">
            {INTERP_STEPS.map(st => <li key={st.title}><span className="pfname"><b>{st.title}</b><span className="pfcoins">{coins(st.of)}</span></span> {linked(st.text, st.links)}</li>)}
          </ol>
        </section>

        <section className="lsec">
          <h2>One chart, read in order</h2>
          <Link href={`/celebrity-birth-charts/${INTERP_WALK.slug}`} className="hex iwho">
            <img src={`/api/img/${INTERP_WALK.slug}`} alt="" width={40} height={40} loading="lazy" />
            <span>{INTERP_WALK.name}. {INTERP_WALK.intro}</span>
          </Link>
          <ul className="iwalk">
            {INTERP_WALK.rows.map(r => (
              <li key={r.label}>
                <div className="pfname"><small>{r.label}</small><div className="pfcoins">{coins(r.of)}</div></div>
                <b>{r.text}</b>
                <span>{r.links.map(l => <Link key={l.href} href={l.href}>{l.t}</Link>)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="lsec">
          <h2>How the entries work</h2>
          <ul className="hhow">
            {INTERP_HOW.map((h, i) => <li key={h.lead}>{i ? <b>{h.lead}</b> : <span className="pfname"><b>{h.lead}</b><span className="pfcoins">{coins(['MARS', 'Virgo', '6'])}</span></span>} {h.text}</li>)}
          </ul>
        </section>

        <section className="lsec">
          <h2>Browse by planet</h2>
          <ul className="popgrid">
            {PLANET_KEYS.map(key => (
              <li key={key}>
                <Link href={`/astrology-planets/${key.toLowerCase()}#signs`}>
                  <Disc disc={{ color: DISC[key], icon: BODY_ICON[key] }} size={44} iconSize={24} />
                  <span><b>{BODY_NAME[key]}</b><small>{BODY_KEYS[key].split(', ')[0]}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <LessonNav />
        <NextLinks links={[
          { href: '/astrology-planets', title: 'The planets', sub: 'What each one stands for.' },
          { href: '/zodiac-signs', title: 'The signs', sub: 'All twelve, one page each.' },
          { href: '/astrology-houses', title: 'The houses', sub: 'The twelve areas of life.' },
          { href: '/astrology-aspects', title: 'The aspects', sub: 'How planets talk to each other.' },
        ]} />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps: GetStaticProps<{ openings: Openings }> = async () => {
  const { readings } = await import('@/lib/content/read')
  const [signs, houses] = await Promise.all([readings('planet_sign'), readings('planet_house')])
  const openings = Object.fromEntries(PLANET_KEYS.map(planet => [planet, [
    ...SIGN_LIST.map(sign => opening(signs.text({ planet, sign }))),
    ...Array.from({ length: 12 }, (_, i) => opening(houses.text({ planet, house: i + 1 }))),
  ]]))
  return { props: { openings }, revalidate: 86400 }
}
