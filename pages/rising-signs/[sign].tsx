import Head from 'next/head'
import type { GetStaticPaths, GetStaticProps } from 'next'
import { breadcrumbSchema, jsonLd } from '@/lib/schema'
import { SIGNS } from '@/lib/interpretations'
import { SIGN_LIST } from '@/lib/constants'
import { Facts, LearnHero, NextLinks, People, PrevNext, Prose } from '@/components/redesign/Learn'
import { GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import type { HomePerson } from '@/lib/redesign/home-view'
import { risingPost, risingPostSlug } from '@/lib/rising-signs'
import { ogTopic } from '@/lib/share/og-url'

// One page per rising sign. The text is the old "<Sign> Rising: What It Means"
// post (now a redirect here, lib/blog-moved.ts); the page adds what a blog post
// could not: the chart ruler, the Descendant across from it, and famous charts
// with that sign rising (timed charts only: no time, no rising sign).
interface Props {
  sign: string
  name: string
  text: string
  people: HomePerson[]
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: [], fallback: 'blocking' })

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const sign = String(params?.sign ?? '')
  const name = SIGN_LIST.find(s => s.toLowerCase() === sign)
  if (!name) return { notFound: true }
  const post = await risingPost(risingPostSlug(name))
  if (!post) return { notFound: true, revalidate: 3600 }
  const { peopleWhere } = await import('@/lib/redesign/people')
  let people: HomePerson[] = []
  try { people = await peopleWhere('rising_sign = $1 AND birth_time IS NOT NULL', [name]) } catch { people = [] }
  const text = post.content.replace(/<[^>]+>/g, '').trim()
  return { props: { sign, name, text, people }, revalidate: 86400 }
}

export default function RisingSignPage({ sign, name, text, people }: Props) {
  const info = SIGNS[name]
  const idx = SIGN_LIST.indexOf(name)
  const opposite = SIGN_LIST[(idx + 6) % 12]
  const prev = SIGN_LIST[(idx + 11) % 12]
  const next = SIGN_LIST[(idx + 1) % 12]
  const ruler = info.ruledBy.split(' (')[0]
  const title = `${name} Rising: Meaning, First Impression and Famous ${name} Risings | Birth Chart Library`
  // Says what the page holds (design review #25, 12/10); it used to be the reading's first line.
  const rulerName = ['Sun', 'Moon'].includes(ruler) ? `the ${ruler}` : ruler
  const description = `What ${name} rising means: the first impression it gives, its chart ruler ${rulerName}, ${opposite} on the Descendant, and famous people with ${name} rising and a recorded birth time.`
  const url = `https://birthchartlibrary.com/rising-signs/${sign}`
  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        {/* Share image (design review #22, 12/10). */}
        <meta property="og:image" key="og:image" content={ogTopic(`rising/${sign}`)} />
        <link rel="canonical" key="canonical" href={url} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
          { name: 'Home', url: 'https://birthchartlibrary.com' },
          { name: 'Rising Signs', url: 'https://birthchartlibrary.com/rising-signs' },
          { name: `${name} Rising`, url },
        ])) }} />
      </Head>
      <main className="rdp"><div className="lrn">
        <LearnHero crumbs={[{ label: 'Rising signs', href: '/rising-signs' }, { label: name }]} disc={{ color: GROUP_COLOR[info.element], icon: signIcon(name) }} kicker="Rising sign" title={`${name} rising`}>
          <p>{name} on the eastern horizon at birth: the first impression, before anyone knows the rest of the chart.</p>
        </LearnHero>

        <Facts items={[
          { label: 'Element', value: info.element },
          { label: 'Mode', value: info.modality },
          { label: 'Chart ruler', value: ruler, href: `/astrology-planets/${ruler.toLowerCase()}` },
          { label: 'Descendant', value: `${opposite}, across the chart`, href: `/rising-signs/${opposite.toLowerCase()}` },
          { label: 'Begins', value: 'The 1st house', href: '/astrology-houses/1' },
          { label: 'The sign itself', value: name, href: `/zodiac-signs/${sign}` },
        ]} />

        <Prose id="read" title={`How ${name} rising works`} text={text} />

        <People id="famous" title={`Famous ${name} risings`} lede="Charts with a recorded birth time. Without the time there is no rising sign, so untimed charts are left off." people={people} />

        <NextLinks links={[
          { href: '/calculators/rising-sign', title: 'Find your rising sign', sub: 'Birth date, time and place. Free, no account.' },
          { href: `/astrology-planets/${ruler.toLowerCase()}`, title: `${ruler}, the chart ruler`, sub: `Where ${ruler} sits says where ${name} rising puts its energy.` },
          { href: `/zodiac-signs/${sign}`, title: `${name} as a sign`, sub: `The sign itself, as a Sun sign and for every planet.` },
          { href: '/rising-signs', title: 'All twelve rising signs', sub: 'What the rising sign is, and how the time sets it.' },
        ]} />

        <PrevNext prev={{ href: `/rising-signs/${prev.toLowerCase()}`, label: `${prev} rising` }} next={{ href: `/rising-signs/${next.toLowerCase()}`, label: `${next} rising` }} />
      </div></main>
    </>
  )
}
