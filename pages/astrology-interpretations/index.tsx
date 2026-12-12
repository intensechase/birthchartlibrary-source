import { useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Link from 'next/link'
import { PLANETS } from '@/lib/interpretations'
import { PLANET_KEYS, PLANET_SLUGS, SIGN_LIST } from '@/lib/constants'
import { BODY_ICON, DISC, ordinal } from '@/lib/redesign/astro'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import { INTERP_INTRO, INTERP_STEPS, INTERP_HOW, INTERP_WALK } from '@/lib/redesign/interp-hub'

export default function InterpretationsPage() {
  const router = useRouter()
  const [planet, setPlanet] = useState('')
  const [place, setPlace] = useState('')
  return (
    <>
      <Head>
        <title>Astrology Interpretation Library: Every Planet in Every Sign and House</title>
        <meta name="description" content="288 entries, every planet in every sign and house. Your chart uses 24 of them: start with your Sun, your Moon and your chart ruler." />
      </Head>
      <main className="rdp"><div className="lrn">
        {/* Owner 12/1: reworked (docs/2026-12-01-HOUSES-HUB-PLAN.md, "Widened"). Copy in lib/redesign/interp-hub.ts. */}
        <LearnHero kicker="Learn" title="Interpretation library">
          {INTERP_INTRO.map((t, i) => <p key={i}>{t}</p>)}
        </LearnHero>

        <div className="invite top">
          <div>
            <h2>Find your 24</h2>
            <p>Make your chart to see every planet’s sign and house, then look each one up here.</p>
          </div>
          <div className="invite-acts">
            <Link href="/birth-chart?ref=interp-index" className="btn">Make my chart</Link>
          </div>
        </div>

        <form className="card lookup" onSubmit={e => { e.preventDefault(); if (planet && place) router.push(`/interpretations/${planet}-in-${place}`) }}>
          <h2>Look up a placement</h2>
          <div className="datein">
            <label className="sr-only" htmlFor="il-p">Planet</label>
            <select id="il-p" value={planet} onChange={e => setPlanet(e.target.value)}>
              <option value="">Planet</option>
              {PLANET_KEYS.map(k => <option key={k} value={PLANET_SLUGS[k]}>{PLANETS[k]?.name}</option>)}
            </select>
            <label className="sr-only" htmlFor="il-s">Sign or house</label>
            <select id="il-s" value={place} onChange={e => setPlace(e.target.value)}>
              <option value="">Sign or house</option>
              <optgroup label="Signs">{SIGN_LIST.map(s => <option key={s} value={s.toLowerCase()}>{s}</option>)}</optgroup>
              <optgroup label="Houses">{Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h} value={`house-${h}`}>{ordinal(h)} house</option>)}</optgroup>
            </select>
            <button className="btn" type="submit" disabled={!planet || !place}>Read it</button>
          </div>
        </form>

        <section className="lsec">
          <h2>Start from a planet</h2>
          <ul className="popgrid">
            {PLANET_KEYS.map(key => PLANETS[key] ? (
              <li key={key}>
                <Link href={`/astrology-planets/${key.toLowerCase()}#signs`}>
                  <Disc disc={{ color: DISC[key] ?? DISC.RISING, icon: BODY_ICON[key] }} size={44} iconSize={24} />
                  <span><b>{PLANETS[key].name}</b><small>24 placements</small></span>
                </Link>
              </li>
            ) : null)}
          </ul>
        </section>

        <section className="lsec">
          <h2>What to read first</h2>
          <ol className="isteps">
            {INTERP_STEPS.map(st => <li key={st.title}><b>{st.title}</b> {st.text}</li>)}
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
                <small>{r.label}</small>
                <b>{r.text}</b>
                <span>{r.links.map(l => <Link key={l.href} href={l.href}>{l.t}</Link>)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="lsec">
          <h2>How the entries work</h2>
          <ul className="hhow">
            {INTERP_HOW.map(h => <li key={h.lead}><b>{h.lead}</b> {h.text}</li>)}
          </ul>
        </section>

        <NextLinks links={[
          { href: '/astrology-planets', title: 'The planets', sub: 'What each one stands for.' },
          { href: '/zodiac-signs', title: 'The signs', sub: 'All twelve, one page each.' },
          { href: '/astrology-houses', title: 'The houses', sub: 'The twelve areas of life.' },
          { href: '/astrology-aspects', title: 'The aspects', sub: 'How planets talk to each other.' },
        ]} />
        <LessonNav />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
