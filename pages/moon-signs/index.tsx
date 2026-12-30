import Head from 'next/head'
import Link from 'next/link'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { SIGN_LIST } from '@/lib/constants'
import { SIGNS } from '@/lib/interpretations'
import type { CSSProperties } from 'react'
import { Disc } from '@/components/redesign/Disc'
import { ogTopic } from '@/lib/share/og-url'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import MoonMonth, { MoonDayBar } from '@/components/redesign/MoonMonth'
import { DISC, ELEMENT_OF, GROUP_COLOR, signIcon } from '@/lib/redesign/astro'

// The Moon sign hub (learning path, owner OK 2026-12-06). The twelve Moon
// sign pages already exist as /interpretations/moon-in-<sign> (the old
// moon-in-* posts 301 there), so this page teaches the idea and points to them.
// Dignities per Lilly: domicile Cancer, exaltation Taurus, detriment
// Capricorn, fall Scorpio.
const LINES: Record<string, { tag?: string; line: string }> = {
  Aries: { line: 'Feelings arrive fast and leave fast. Furious at ten, over it by ten fifteen, slightly confused why everyone else is still upset.' },
  Taurus: { tag: 'exaltation', line: 'Comfort is physical: good food, a soft chair, the same routine. Change is welcome, as long as it happens to someone else.' },
  Gemini: { line: 'Feelings get talked through, sometimes before they are felt. A bad mood is mostly boredom wearing a disguise.' },
  Cancer: { tag: 'own sign', line: 'Home, family and memory run deep. The shell is there for a reason, and the people inside it are looked after for life.' },
  Leo: { line: 'Needs to be seen and appreciated, and gives warmth generously in return. Hurt feelings tend to show up as pride.' },
  Virgo: { line: 'Calms down by fixing something. Care looks like practical help, and worry looks like a list.' },
  Libra: { line: 'Needs peace, fairness and someone to talk it over with. Will smooth things over first and say what was wrong later.' },
  Scorpio: { tag: 'fall', line: 'Feelings run deep and stay private. Trust is given slowly, and remembered for a very long time, in both directions.' },
  Sagittarius: { line: 'Needs room. Gets out of a bad mood by going somewhere, or by deciding it was a lesson.' },
  Capricorn: { tag: 'detriment', line: 'Feelings get handled like a job: quietly, responsibly, and once the job is done. Not having time for them is not the same as not having them.' },
  Aquarius: { line: 'Needs independence and a little distance. Cares about people in general with real passion, and about one person in particular a bit more awkwardly.' },
  Pisces: { line: 'Soaks up the mood of the room. Needs time alone, or with music, to wring it back out.' },
}

// Lilly's four conditions, in the order the paragraph names them.
const STRONG = [['Cancer', 'At home'], ['Taurus', 'Exalted'], ['Capricorn', 'Detriment'], ['Scorpio', 'Fall']]

const TITLE = 'Moon Signs: What Your Moon Sign Means, Sign by Sign'
const DESC = 'Your Moon sign is the sign the Moon was in when you were born: your needs, moods and habits. How to find it from your birth date, and all twelve Moon signs.'

export default function MoonSignsHub() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESC} />
        <meta property="og:image" key="og:image" content={ogTopic('moon')} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/moon-signs" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
          { name: 'Home', url: 'https://birthchartlibrary.com' },
          { name: 'Moon Signs', url: 'https://birthchartlibrary.com/moon-signs' },
        ])) }} />
      </Head>
      <main className="rdp"><div className="lrn aspage">
        <LearnHero title="Moon signs" crumbs={[{ label: 'Signs', href: '/zodiac-signs' }, { label: 'Moon signs' }]}>
          <p>The sign the Moon was in when you were born. The second of the Big Three: what you need, how you react, and what you do when nobody is watching.</p>
        </LearnHero>

        <MoonMonth lines={SIGN_LIST.map(s => LINES[s].line)} />

        <section className="lsec">
          <h2>What the Moon sign is</h2>
          <p>The Moon moves faster than anything else in the chart, about 13 degrees a day. It crosses a sign in two to two and a half days and goes all the way around the zodiac in about 27 days. That speed is why two people born a week apart usually share a Sun sign and never share a Moon sign.</p>
          <div className="dstiles mmtwo">
            {([['sun', 'Sun', 'who you\u2019re aiming to be'], ['moon', 'Moon', 'what you need']] as const).map(([icon, name, means]) => (
              <div key={name} className="dstile" style={{ '--k': DISC[name.toUpperCase()] } as CSSProperties}><Disc disc={{ color: DISC[name.toUpperCase()], icon }} size={36} iconSize={22} /><b>{name}</b><small>{means}</small></div>
            ))}
          </div>
          <p>Astrologers read the Sun as what you aim at and the Moon as what you need to get there in one piece: moods, comfort, habits, the reactions that come before any thinking. Old astrology gave the Moon women, travelers and the common people, and counted her the nearest planet to the Earth.</p>
        </section>

        <section className="lsec">
          <h2>Finding yours</h2>
          <p>Your birth date is usually enough. The Moon stays in one sign for about two days, so on most days it is in the same sign from midnight to midnight. If it changed sign on the day you were born, the birth time decides which one you have. Our chart pages only show a Moon sign without a birth time when the Moon held one sign all day.</p>
          <MoonDayBar />
          <p><Link href="/calculators/sun-moon-rising">Find your Sun, Moon and rising sign</Link>, free and with no account.</p>
        </section>

        <section className="lsec" id="signs">
          <h2>The twelve Moon signs</h2>
          <p className="lede">One line each. Open a sign for the full reading and famous people with that Moon sign.</p>
          <ol className="hlist">
            {SIGN_LIST.map(name => {
              const l = LINES[name]
              return (
                <li key={name}>
                  <Link href={`/interpretations/moon-in-${name.toLowerCase()}`} className="hhead">
                    <Disc disc={{ color: GROUP_COLOR[SIGNS[name]?.element ?? 'Fire'], icon: signIcon(name) }} size={44} iconSize={24} />
                    <span><b>Moon in {name}</b><small>{l.tag ? `The Moon’s ${l.tag}` : SIGNS[name]?.element}</small></span>
                  </Link>
                  <p>{l.line}</p>
                </li>
              )
            })}
          </ol>
        </section>

        <section className="lsec">
          <h2>Where the Moon is strongest</h2>
          <div className="dstiles mmfour">
            {STRONG.map(([s, how]) => <div key={s} className="dstile" style={{ '--k': GROUP_COLOR[ELEMENT_OF[s]] } as CSSProperties}><Disc disc={{ color: GROUP_COLOR[ELEMENT_OF[s]], icon: signIcon(s) }} size={36} iconSize={22} /><small className="role">{how}</small><b>{s}</b></div>)}
          </div>
          <p>Traditional astrology ranks how easily a planet does its job in each sign. For the Moon, the table runs like this: at home in <Link href="/interpretations/moon-in-cancer">Cancer</Link>, exalted in <Link href="/interpretations/moon-in-taurus">Taurus</Link>, in detriment in <Link href="/interpretations/moon-in-capricorn">Capricorn</Link> and in fall in <Link href="/interpretations/moon-in-scorpio">Scorpio</Link>. The <Link href="/blog/planetary-dignity-rulership-exaltation">dignity lesson</Link> explains the scheme.</p>
          <p>A Moon in detriment or fall still has feelings. It just tends to express them in a way that sign isn’t built for, so they take a different road. A Moon in Capricorn tends to show love by turning up, on time, with whatever was needed.</p>
        </section>

        <LessonNav />
        <NextLinks links={[
          { href: '/calculators/sun-moon-rising', title: 'Find your Moon sign', sub: 'Birth date, plus time and place if you have them.' },
          { href: '/blog/the-big-three-astrology-sun-moon-rising', title: 'The Big Three', sub: 'How the Sun, Moon and rising sign work together.' },
          { href: '/astrology-planets/moon', title: 'The Moon as a planet', sub: 'What it rules, and the Moon in each house.' },
          { href: '/rising-signs', title: 'Rising signs', sub: 'The third of the Big Three.' },
        ]} />
      </div></main>
    </>
  )
}

export const getStaticProps = async () => ({ props: {}, revalidate: 86400 })
