import Head from 'next/head'
import Link from 'next/link'
import type { GetStaticProps } from 'next'
import { buildSkyNow, type SkyNow } from '@/lib/redesign/sky-now'
import { DISC, BODY_ICON } from '@/lib/redesign/astro'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import { ECLIPSES_CHECKED_THROUGH } from '@/lib/eclipses'

// The sky now: today's planets, the Moon, and the next 60 days of sky events, from the ephemeris.
// The evergreen home for dated sky posts (docs/site/4-pipeline.md gap 1; owner liked it 12/7).
// Replaces /daily/<date> and /this-week (redirected in next.config.ts).

interface Props { sky: SkyNow; builtAt: string }

export const getStaticProps: GetStaticProps<Props> = async () => {
  const now = new Date()
  const sky = await buildSkyNow(now, 60)
  const builtAt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(now) + ' ET'
  return { props: { sky, builtAt }, revalidate: 3600 }
}

const KIND_LABEL: Record<string, string> = { ingress: 'Sign change', station: 'Station', lunation: 'Moon' }

export default function SkyPage({ sky, builtAt }: Props) {
  const title = 'The Sky Now: Where the Planets Are Today and What Comes Next'
  const desc = `Where every planet is today (${sky.asOf}), the Moon's phase and sign, and the next ${sky.days} days of sign changes, retrogrades, new and full moons.`
  const retro = sky.bodies.filter(b => b.retro).map(b => b.name)
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/sky" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
      </Head>
      <main className="rdp"><div className="lrn">
        <LearnHero crumbs={[{ label: 'Learn', href: '/start' }, { label: 'The sky now' }]} title="The sky now">
          <p>
            {sky.asOf}. The Moon is in <Link href={`/interpretations/moon-in-${sky.moon.sign.toLowerCase()}`}>{sky.moon.sign}</Link>, {sky.moon.phase.toLowerCase()} and {sky.moon.lit}% lit,
            moving into {sky.moon.nextSign} {sky.moon.nextSignWhen}.
            {retro.length ? <> Retrograde right now: {retro.join(', ').replace(/, ([^,]*)$/, ' and $1')}.</> : <> No planet is retrograde right now.</>}
          </p>
          <p className="disclose">Computed from the Swiss Ephemeris. Updated {builtAt}; times are US Eastern.</p>
        </LearnHero>

        <section className="lsec" id="planets">
          <h2>Where the planets are</h2>
          <p className="lede">Each planet&apos;s sign and degree today. Open one to read what it stands for.</p>
          <ul className="rank">
            {sky.bodies.map(b => (
              <li key={b.id}>
                <Link href={`/astrology-planets/${b.id.toLowerCase()}`}>
                  <Disc disc={{ color: DISC[b.id] ?? DISC.RISING, icon: BODY_ICON[b.id] }} size={40} iconSize={22} />
                  <span className="rt"><b>{b.name} in {b.sign}</b><small>{b.degree}° {b.minute}′ {b.sign}{b.retro ? ', retrograde' : ''}</small></span>
                  <span className="rs"><em>{b.retro ? 'Rx' : ''}</em></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="lsec" id="coming-up">
          <h2>Coming up</h2>
          <p className="lede">The next {sky.days} days: sign changes, stations, and new and full moons, timed to the minute.</p>
          {sky.events.length ? (
            <ul className="rank">
              {sky.events.map(e => (
                <li key={e.iso + e.body + e.kind}>
                  <Link href={e.href}>
                    <Disc disc={{ color: DISC[e.body] ?? DISC.RISING, icon: BODY_ICON[e.body] }} size={40} iconSize={22} />
                    <span className="rt"><b>{e.eclipse ? `${e.title}: ${e.eclipse.toLowerCase()}` : e.title}</b><small>{e.when}</small></span>
                    <span className="rs"><em>{e.eclipse ? 'Eclipse' : KIND_LABEL[e.kind]}</em></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p>No sign changes, stations or lunations in the next {sky.days} days.</p>}
          <p className="disclose">Eclipses are marked from NASA&apos;s eclipse tables, checked through {ECLIPSES_CHECKED_THROUGH.slice(0, 4)}.</p>
        </section>

        <section className="lsec" id="your-chart">
          <h2>What it means for you</h2>
          <p>
            The sky today is the same for everyone. What astrologers read is how it lines up with your own birth chart: a planet
            passing over a placement of yours is called a transit. <Link href="/blog/how-to-read-transits">How to read transits</Link> explains the method.
          </p>
        </section>

        <NextLinks links={[
          { href: '/birth-chart', title: 'Your birth chart', sub: 'Your planets by sign and degree, to set beside today’s sky.' },
          { href: '/blog#sky-calendar', title: 'Sky calendar articles', sub: 'Sign seasons, retrogrades and eclipses, one post each.' },
          { href: '/blog/moon-phases-meaning', title: 'Moon phases', sub: 'What the new and full moon are, and how astrologers read them.' },
        ]} />
      </div></main>
    </>
  )
}
