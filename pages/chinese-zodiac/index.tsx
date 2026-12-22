import Head from 'next/head'
import Link from 'next/link'
import { ANIMALS, ANIMAL_CHAR, CZ_ELEMENT_COLOR, getChineseZodiac } from '@/lib/chinese-zodiac'
import { breadcrumbSchema, itemListSchema, jsonLd } from '@/lib/schema'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, TileGrid } from '@/components/redesign/Learn'
import { CZ_INTRO, CZ_TRAP, CZ_HOW, CZ_FACES } from '@/lib/redesign/cz-hub'
import { ogTopic } from '@/lib/share/og-url'

export default function ChineseZodiacPage({ traits }: { traits: Record<string, string> }) {
  // Recent and upcoming years for quick reference
  const recentYears = Array.from({ length: 20 }, (_, i) => 2015 + i)

  return (
    <>
      <Head>
        <title>Chinese Zodiac: The 12 Animals, 5 Elements, and Why January Birthdays Get It Wrong</title>
        <meta name="description" content="Your Chinese zodiac animal comes from your birth year, but the year starts at the Lunar New Year, not January 1. The 12 animals, the 5 elements, and a famous face for each." />
        <link rel="canonical" href="https://birthchartlibrary.com/chinese-zodiac" key="canonical" />
        <meta property="og:title" content="Chinese Zodiac: All 12 Animals, Elements & Year Calculator" />
        <meta property="og:description" content="Your Chinese zodiac animal comes from your birth year, but the year starts at the Lunar New Year, not January 1. The 12 animals, the 5 elements, and a famous face for each." />
        <meta property="og:url" content="https://birthchartlibrary.com/chinese-zodiac" />
        <meta property="og:image" key="og:image" content={ogTopic('chinese')} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Chinese Zodiac', url: 'https://birthchartlibrary.com/chinese-zodiac' },
      ])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemListSchema(
        ANIMALS.map(a => ({ name: `The ${a}`, url: `https://birthchartlibrary.com/chinese-zodiac/${a.toLowerCase()}` }))
      )) }} />
      <main className="rdp"><div className="lrn">
        {/* Owner 12/1: light touch (docs/2026-12-01-HOUSES-HUB-PLAN.md, "Widened"). Copy in lib/redesign/cz-hub.ts. */}
        <LearnHero kicker="Learn" title="Chinese zodiac">
          {CZ_INTRO.map((t, i) => <p key={i}>{t}</p>)}
        </LearnHero>

        <div className="invite top">
          <div>
            <h2>Find your animal from your birth date</h2>
            <p>The finder checks the date your Chinese year actually began.</p>
          </div>
          <div className="invite-acts">
            <Link href="/calculators/chinese-zodiac?ref=cz-index" className="btn">Find my animal</Link>
          </div>
        </div>

        <section className="lsec">
          <h2>The January mistake</h2>
          <p className="lede">Famous people who are not the animal their birth year suggests.</p>
          <ul className="cpl">
            {CZ_TRAP.map(c => (
              <li key={c.a.slug}>
                <Link href={`/celebrity-birth-charts/${c.a.slug}`}>
                  <span className="cpl-faces">
                    <img src={`/api/img/${c.a.slug}`} alt="" width={48} height={48} loading="lazy" />
                    {c.b ? <img src={`/api/img/${c.b.slug}`} alt="" width={48} height={48} loading="lazy" /> : null}
                  </span>
                  <span className="cpl-body">
                    <small>{c.a.name}{c.b ? ` and ${c.b.name}` : ''}</small>
                    <b>{c.title}</b>
                    <span>{c.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="lsec">
          <h2>How it works</h2>
          <ul className="hhow">
            {CZ_HOW.map(h => <li key={h.lead}><b>{h.lead}</b> {h.text}</li>)}
          </ul>
        </section>

        <section className="lsec">
          <h2>The twelve animals</h2>
          <ul className="popgrid">
            {ANIMALS.map(a => (
              <li key={a}>
                <Link href={`/chinese-zodiac/${a.toLowerCase()}`}>
                  <Disc disc={{ color: '#C3CBFF', text: ANIMAL_CHAR[a] }} size={44} />
                  <span><b>{a}</b><small>{traits[a]}</small></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="lsec">
          <h2>One famous face per animal</h2>
          <ul className="czfaces">
            {ANIMALS.map(a => { const f = CZ_FACES[a]; return f ? (
              <li key={a}>
                <Link href={`/celebrity-birth-charts/${f.slug}`} className="hex">
                  <img src={`/api/img/${f.slug}`} alt="" width={40} height={40} loading="lazy" />
                  <span><b>{f.name}</b> {f.label}</span>
                </Link>
              </li>
            ) : null })}
          </ul>
        </section>

        <section className="lsec">
          <h2>Years at a glance</h2>
          <p className="lede">Each year starts at Chinese New Year, in late January or February.</p>
          <TileGrid items={recentYears.map(y => { const { animal, element } = getChineseZodiac(y); return { href: `/chinese-zodiac/year/${y}`, label: String(y), sub: `${element} ${animal}`, dot: CZ_ELEMENT_COLOR[element] } })} />
        </section>

        <NextLinks links={[
          { href: '/calculators/chinese-zodiac', title: 'Find your animal', sub: 'Your animal and element from any birth date.' },
          { href: '/birth-chart', title: 'Your Western birth chart', sub: 'Sun, Moon and rising from your birth time, free.' },
        ]} />
      </div></main>
    </>
  )
}

// Daily refresh makes Next send s-maxage=86400, so the Cloudflare page rule
// caches this page (with no data loading it sent no Cache-Control: BYPASS).
// traits: the short line per animal, from site_texts (12/12).
export const getStaticProps = async () => {
  const { czTraits } = await import('@/lib/content/cz-texts')
  return { props: { traits: await czTraits() }, revalidate: 86400 }
}
