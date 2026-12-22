import Head from 'next/head'
import Link from 'next/link'
import type { GetStaticProps } from 'next'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { SIGNS } from '@/lib/interpretations'
import { SIGN_LIST } from '@/lib/constants'
import { Disc } from '@/components/redesign/Disc'
import { LearnHero, NextLinks, LessonNav } from '@/components/redesign/Learn'
import { GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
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

export default function RisingSignsHub({ sections, lines }: Props) {
  const [intro, ...rest] = sections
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
      <main className="rdp"><div className="lrn">
        <LearnHero kicker="Learn" title="Rising signs" crumbs={[{ label: 'Signs', href: '/zodiac-signs' }, { label: 'Rising signs' }]}>
          <p>The sign that was coming up in the east when you were born. It is the first impression, it starts the houses, and it changes about every two hours.</p>
        </LearnHero>

        {intro ? <section className="lsec"><h2>{intro.head}</h2><div dangerouslySetInnerHTML={{ __html: intro.html }} /></section> : null}

        <section className="lsec" id="signs">
          <h2>The twelve rising signs</h2>
          <p className="lede">One line each. Open a sign for the full read and famous charts with that rising sign.</p>
          <ol className="hlist">
            {SIGN_LIST.map(name => (
              <li key={name}>
                <Link href={`/rising-signs/${name.toLowerCase()}`} className="hhead">
                  <Disc disc={{ color: GROUP_COLOR[SIGNS[name]?.element ?? 'Fire'], icon: signIcon(name) }} size={44} iconSize={24} />
                  <span><b>{name} rising</b><small>chart ruler {SIGNS[name]?.ruledBy.split(' (')[0]}</small></span>
                </Link>
                {lines[name] ? <p>{lines[name]}</p> : null}
              </li>
            ))}
          </ol>
        </section>

        {rest.map(s => (
          <section className="lsec" key={s.head}><h2>{s.head}</h2><div dangerouslySetInnerHTML={{ __html: s.html }} /></section>
        ))}

        <NextLinks links={[
          { href: '/calculators/rising-sign', title: 'Find your rising sign', sub: 'Birth date, time and place. Free, no account.' },
          { href: '/blog/the-big-three-astrology-sun-moon-rising', title: 'The Big Three', sub: 'How the Sun, Moon and rising sign work together.' },
          { href: '/astrology-houses/1', title: 'The 1st house', sub: 'The house the rising sign begins.' },
          { href: '/zodiac-signs', title: 'The twelve signs', sub: 'Elements, modes and what each sign means.' },
        ]} />
        <LessonNav />
      </div></main>
    </>
  )
}
