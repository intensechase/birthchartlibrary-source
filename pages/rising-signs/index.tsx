import Head from 'next/head'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import type { GetStaticProps } from 'next'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { SIGNS } from '@/lib/interpretations'
import { SIGN_LIST } from '@/lib/constants'
import { Disc } from '@/components/redesign/Disc'
import EastSky, { RiseStrip } from '@/components/redesign/EastSky'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import { DISC, ELEMENT_OF, GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import { RISING_GUIDE_SLUG, guideSections, guideSignLines, risingPost } from '@/lib/rising-signs'
import { ogTopic } from '@/lib/share/og-url'

// The rising-sign hub. Its text is the old "Your Rising Sign: The Complete
// Guide" post (now a redirect here, lib/blog-moved.ts), minus the sign-by-sign
// section: each sign has its own page, and the list below gives one line each.
interface Props {
  sections: { head: string; html: string }[]
  lines: Record<string, string>
}

export const getStaticProps: GetStaticProps<Props> = async () => {
  const guide = await risingPost(RISING_GUIDE_SLUG)
  if (!guide) return { notFound: true, revalidate: 3600 }
  return { props: { sections: guideSections(guide.content), lines: guideSignLines(guide.content) }, revalidate: 86400 }
}

const TITLE = 'Rising Signs: What Your Ascendant Means, Sign by Sign'
const DESC = 'The rising sign is the sign coming up in the east when you were born: the first impression, the chart ruler, and why the birth time matters. All twelve, each with famous charts.'

const signDisc = (s: string) => <Disc disc={{ color: GROUP_COLOR[ELEMENT_OF[s]], icon: signIcon(s) }} size={40} iconSize={24} />
const BIG_THREE = [
  { id: 'SUN', icon: 'sun', name: 'Sun', means: 'who you\u2019re aiming to be' },
  { id: 'MOON', icon: 'moon', name: 'Moon', means: 'what you need' },
  { id: 'RISING', icon: 'ascendant', name: 'Rising', means: 'how you come across' },
] as const

const NEEDS = [['Date', 'Your birthday', 'with the year'], ['Time', 'To the minute', 'if you can'], ['Place', 'The city', 'of your birth']]

// Small still pictures, each right above the paragraph that has these words in it. If the words are changed in the
// database, the picture is simply left off.
const PICTURES: { at: string; node: ReactNode }[] = [
  { at: 'The real span varies', node: <RiseStrip /> },
  { at: 'The Sun sign describes the core', node: (
    <div className="dstiles es3">{BIG_THREE.map(b => (
      <div key={b.id} className="dstile" style={{ ['--k' as string]: DISC[b.id] } as CSSProperties}><Disc disc={{ color: DISC[b.id], icon: b.icon }} size={36} iconSize={22} /><b>{b.name}</b><small>{b.means}</small></div>
    ))}</div>
  ) },
  { at: 'it takes an accurate birth time to', node: (
    <div className="dstiles es3">{NEEDS.map(([role, name, note]) => <div key={role} className="dstile" style={{ ['--k' as string]: 'var(--linkhi)' } as CSSProperties}><small className="role">{role}</small><b>{name}</b><small>{note}</small></div>)}</div>
  ) },
  { at: 'gets a title of its own', node: (
    <div className="esrule">
      <p>{signDisc('Scorpio')}<span>Scorpio rising is ruled by</span><Disc disc={{ color: DISC.MARS, icon: 'mars' }} size={40} iconSize={24} /><b>Mars</b></p>
      <p>{signDisc('Leo')}<span>Leo rising is ruled by</span><Disc disc={{ color: DISC.SUN, icon: 'sun' }} size={40} iconSize={24} /><b>the Sun</b></p>
    </div>
  ) },
]

// One paragraph runs past ten lines on a phone, so it's shown as two. No words change.
const LONG = / (It also arranges the houses)/

export default function RisingSignsHub({ sections, lines }: Props) {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESC} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESC} />
        <meta property="og:image" key="og:image" content={ogTopic('rising')} />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/rising-signs" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
          { name: 'Home', url: 'https://birthchartlibrary.com' },
          { name: 'Rising Signs', url: 'https://birthchartlibrary.com/rising-signs' },
        ])) }} />
      </Head>
      <main className="rdp"><div className="lrn aspage">
        <LearnHero title="Rising signs" crumbs={[{ label: 'Signs', href: '/zodiac-signs' }, { label: 'Rising signs' }]}>
          <p>Your rising sign is the one that was coming up in the east when you were born. Face east and wait: all twelve come up, one after another, in about a day.</p>
        </LearnHero>

        <EastSky rows={SIGN_LIST.map(name => ({ name, ruler: SIGNS[name]?.ruledBy.split(' (')[0] ?? '', modern: / (\w+) \(modern\)/.exec(SIGNS[name]?.ruledBy ?? '')?.[1] ?? null, line: lines[name] ?? '' }))} />

        {sections.map(({ head, html }) => {
          const s = { head, html: html.replace(LONG, '</p><p>$1') }
          const art = PICTURES.find(p => s.html.includes(p.at))
          const cut = art ? s.html.lastIndexOf('<p>', s.html.indexOf(art.at)) : -1
          return (
            <section className="lsec" key={s.head}>
              <h2>{s.head}</h2>
              {art && cut > 0 ? <div dangerouslySetInnerHTML={{ __html: s.html.slice(0, cut) }} /> : null}
              {art && cut >= 0 ? art.node : null}
              <div dangerouslySetInnerHTML={{ __html: s.html.slice(Math.max(0, cut)) }} />
            </section>
          )
        })}

        <LessonNav />
        <NextLinks links={[
          { href: '/calculators/rising-sign', title: 'Find your rising sign', sub: 'Birth date, time and place. Free, no account.' },
          { href: '/blog/the-big-three-astrology-sun-moon-rising', title: 'The Big Three', sub: 'How the Sun, Moon and rising sign work together.' },
          { href: '/astrology-houses/1', title: 'The 1st house', sub: 'The house the rising sign begins.' },
          { href: '/zodiac-signs', title: 'The twelve signs', sub: 'Elements, modes and what each sign means.' },
        ]} />
      </div></main>
    </>
  )
}
