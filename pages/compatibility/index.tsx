import { useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Link from 'next/link'
import type { GetStaticProps } from 'next'
import { SIGN_ORDER, getPairSlug, getElementCombo, ELEMENT_SCORE } from '@/lib/interpretations/compatibility-helpers'
import { SIGNS } from '@/lib/interpretations/signs'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import { coupleHref } from '@/lib/couple-slugs'
import { COMPAT_INTRO, COMPAT_HOW, COMPAT_COUPLES } from '@/lib/redesign/compat-hub'
import { ogTopic } from '@/lib/share/og-url'

const SCORE_COLOR: Record<string, string> = {
  high: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-red-100 text-red-800',
}

interface Props {
  // Only 10 unique element combos exist — precomputing here keeps the
  // heavy compatibility data table off the client bundle (TODO P8).
  scoreClassByCombo: Record<string, string>
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const ELEMENTS = ['Fire', 'Earth', 'Air', 'Water']
  const scoreClassByCombo: Record<string, string> = {}
  for (const a of ELEMENTS) {
    for (const b of ELEMENTS) {
      const combo = getElementCombo(a, b)
      if (scoreClassByCombo[combo]) continue
      const score = ELEMENT_SCORE[combo] ?? 50
      scoreClassByCombo[combo] =
        score >= 75 ? SCORE_COLOR.high
        : score >= 55 ? SCORE_COLOR.medium
        : SCORE_COLOR.low
    }
  }
  return { props: { scoreClassByCombo }, revalidate: 2592000 }
}

export default function CompatibilityPage({ scoreClassByCombo }: Props) {
  const router = useRouter()
  const [sign1, setSign1] = useState('')
  const [sign2, setSign2] = useState('')

  function handleGo() {
    if (!sign1 || !sign2) return
    router.push(`/compatibility/${getPairSlug(sign1, sign2)}`)
  }

  return (
    <>
      <Head>
        <title>Zodiac Sign Compatibility: All 78 Sign Pairs, and What They Leave Out</title>
        <meta name="description" content="Two Sun signs tell you whether the first conversation goes well. How every sign pair gets along, the element shortcut, and three long marriages the scores got wrong." />
        <meta property="og:image" key="og:image" content={ogTopic('compat')} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Compatibility', url: 'https://birthchartlibrary.com/compatibility' },
      ])) }} />
      <main className="rdp"><div className="lrn">
        {/* Owner 12/1: reworked (docs/2026-12-01-HOUSES-HUB-PLAN.md, "Widened"). Copy in lib/redesign/compat-hub.ts. */}
        <LearnHero kicker="Learn" title="Sign compatibility">
          {COMPAT_INTRO.map((t, i) => <p key={i}>{t}</p>)}
        </LearnHero>

        <form className="card lookup" onSubmit={e => { e.preventDefault(); handleGo() }}>
          <h2>Check two signs</h2>
          <div className="datein">
            <label className="sr-only" htmlFor="cp-a">Your sign</label>
            <select id="cp-a" value={sign1} onChange={e => setSign1(e.target.value)}>
              <option value="">Your sign</option>
              {SIGN_ORDER.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <label className="sr-only" htmlFor="cp-b">Their sign</label>
            <select id="cp-b" value={sign2} onChange={e => setSign2(e.target.value)}>
              <option value="">Their sign</option>
              {SIGN_ORDER.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="btn" type="submit" disabled={!sign1 || !sign2}>Read the pairing</button>
          </div>
        </form>

        <section className="lsec">
          <h2>Start from one sign</h2>
          <p className="lede">Each sign with all twelve others, ranked.</p>
          <ul className="popgrid">
            {SIGN_ORDER.map(s => (
              <li key={s}>
                <Link href={`/compatibility/${s.toLowerCase()}`}>
                  <Disc disc={{ color: GROUP_COLOR[SIGNS[s]?.element ?? 'Fire'], icon: signIcon(s) }} size={44} iconSize={24} />
                  <span><b>{s}</b><small>{SIGNS[s]?.element}, {SIGNS[s]?.modality}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="lsec">
          <h2>How compatibility works</h2>
          <ul className="hhow">
            {COMPAT_HOW.map(h => <li key={h.lead}><b>{h.lead}</b> {h.text}</li>)}
          </ul>
        </section>

        <section className="lsec">
          <h2>Past the first date</h2>
          <p className="lede">Three long marriages, and what the Sun signs leave out.</p>
          <ul className="cpl">
            {COMPAT_COUPLES.map(c => (
              <li key={c.a.slug}>
                <Link href={coupleHref(c.a.slug, c.b.slug)}>
                  <span className="cpl-faces">
                    <img src={`/api/img/${c.a.slug}`} alt="" width={48} height={48} loading="lazy" />
                    <img src={`/api/img/${c.b.slug}`} alt="" width={48} height={48} loading="lazy" />
                  </span>
                  <span className="cpl-body">
                    <small>{c.a.name} and {c.b.name}</small>
                    <b>{c.title}</b>
                    <span>{c.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="invite top">
          <div>
            <h2>Go past the Sun signs</h2>
            <p>Compare two full charts: Moons, Venuses, Mars and all, with the aspects between them.</p>
          </div>
          <div className="invite-acts">
            <Link href="/calculators/synastry?ref=compat-index" className="btn">Compare two charts</Link>
            <Link href="/love/celebrity-couples" className="tlink">Celebrity couples</Link>
          </div>
        </div>

        <NextLinks links={[
          { href: '/calculators/synastry', title: 'Compare two full charts', sub: 'Sun signs are only the start. Synastry compares every planet.' },
          { href: '/love/celebrity-couples', title: 'Celebrity couples', sub: 'Real charts, real compatibility.' },
          { href: '/birth-chart?ref=compat-index', title: 'Your free birth chart', sub: 'Your Moon, Venus and rising sign shape how you love, too.' },
        ]} />
      </div></main>
    </>
  )
}
