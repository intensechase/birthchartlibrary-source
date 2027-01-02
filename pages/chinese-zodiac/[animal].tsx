import { aOrAn } from '@/lib/a-or-an'
import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import { ANIMALS, ANIMAL_CHAR, compatTiles, ANIMAL_EMOJI, CZ_ELEMENT_COLOR, czYearsSql, getYearsForAnimal, getChineseZodiac } from '@/lib/chinese-zodiac'
import type { AnimalText } from '@/lib/content/cz-texts'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import type { HomePerson } from '@/lib/redesign/home-view'
import { Facts, Fold, LearnHero, NextLinks, People, PrevNext, Prose, TileGrid } from '@/components/redesign/Learn'
import { ogTopic } from '@/lib/share/og-url'

function capitalize(s: string) { return s.charAt(0).toUpperCase() + s.slice(1) }

interface Props {
  animal: string
  people: HomePerson[]
  info: AnimalText
  byElement: Record<string, string> // element -> the combined text (site_texts, 12/12)
}

export const getStaticPaths: GetStaticPaths = async () => {
  const paths = ANIMALS.map(a => ({ params: { animal: a.toLowerCase() } }))
  return { paths, fallback: false }
}

export const getStaticProps: GetStaticProps<Props> = async (context) => {
  const animal = context.params?.animal as string
  const name = capitalize(animal)
  const { czAnimal, czAnimalElement } = await import('@/lib/content/cz-texts')
  const info = await czAnimal(name)
  if (!info) {
    return { notFound: true }
  }
  const byElement: Record<string, string> = {}
  for (const el of ['Wood', 'Fire', 'Earth', 'Metal', 'Water']) byElement[el] = await czAnimalElement(name, el)
  // Famous people born in any of this animal's years, by the real New Year dates.
  const { peopleWhere } = await import('@/lib/redesign/people')
  let people: HomePerson[] = []
  try { people = await peopleWhere(czYearsSql(getYearsForAnimal(name)), []) } catch { people = [] }
  return { props: { animal, people, info, byElement } }
}

export default function AnimalPage({ animal, people, info, byElement }: Props) {
  const name = capitalize(animal)

  const years = getYearsForAnimal(name)
  const idx = ANIMALS.indexOf(name as typeof ANIMALS[number])
  const prevAnimal = ANIMALS[(idx - 1 + 12) % 12]
  const nextAnimal = ANIMALS[(idx + 1) % 12]

  const faqs = [
    { question: `What are ${name} personality traits in Chinese astrology?`, answer: `The ${name} is known for being ${info.traits.toLowerCase()}. Key strengths include ${info.strengths.toLowerCase()}. Growth areas include ${info.challenges.toLowerCase()}.` },
    { question: `Who is compatible with the ${name}?`, answer: info.compatibility },
    { question: `What years are ${name} years?`, answer: `${name} years repeat on a 12-year cycle. Recent and upcoming ${name} years include: ${years.filter(y => y >= 1960 && y <= 2043).join(', ')}.` },
    { question: `What is the ${name} in the Chinese zodiac?`, answer: info.description.replace(/\.\.\./g, '.') },
  ]

  return (
    <>
      <Head>
        <title>{`Year of the ${name}: Chinese Zodiac Personality & Traits`}</title>
        <meta name="description" content={`Everything about the ${name} in the Chinese zodiac: personality traits, strengths, challenges, compatibility, element variations, and which years are ${name} years.`} />
        <meta property="og:title" content={`Year of the ${name}: Chinese Zodiac Personality & Traits`} />
        <meta property="og:description" content={`Everything about the ${name} in the Chinese zodiac: personality traits, strengths, challenges, compatibility, element variations, and which years are ${name} years.`} />
        <meta property="og:image" key="og:image" content={ogTopic(`chinese/${animal}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Chinese Zodiac', url: 'https://birthchartlibrary.com/chinese-zodiac' },
        { name: `The ${name}`, url: `https://birthchartlibrary.com/chinese-zodiac/${animal}` },
      ])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqs)) }} />
      <main className="rdp"><div className="lrn">
        <LearnHero
          crumbs={[{ label: 'Chinese zodiac', href: '/chinese-zodiac' }, { label: name }]}
          disc={{ color: '#C3CBFF', text: ANIMAL_CHAR[name] }}
          kicker="Chinese zodiac"
          title={`The ${name}`}
        >
          <p>People born in {name} years tend to be {info.traits.toLowerCase()}. The {name} comes around every twelve years, each time with a different element.</p>
        </LearnHero>

        <Facts items={[
          { label: 'Strengths', value: info.strengths },
          { label: 'Challenges', value: info.challenges },
          ...compatTiles(info.compatibility),
        ]} />

        <Prose title={`About the ${name}`} text={info.description} />

        <section className="lsec">
          <h2>{name} years</h2>
          <p className="lede">Each year starts at Chinese New Year, in late January or February.</p>
          <TileGrid items={years.map(y => { const { element } = getChineseZodiac(y); return { href: `/chinese-zodiac/year/${y}`, label: String(y), sub: element, dot: CZ_ELEMENT_COLOR[element] } })} />
        </section>

        <section className="lsec">
          <h2>The {name} by element</h2>
          <p className="lede">The element of your birth year changes how the {name} shows up. Open one to read it.</p>
          {(['Wood', 'Fire', 'Earth', 'Metal', 'Water'] as const).map(element => (
            <Fold key={element} title={`${element} ${name}`} disc={{ color: CZ_ELEMENT_COLOR[element], text: ANIMAL_CHAR[name] }}>
              {byElement[element].split(/\n\s*\n/).map(t => t.trim()).filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}
            </Fold>
          ))}
        </section>

        <People title={`Famous ${name}s`} lede={`Born in ${aOrAn(name)} year.`} people={people} />

        <NextLinks links={[
          { href: '/calculators/chinese-zodiac', title: 'Find your animal', sub: 'Your animal and element from any birth date.' },
          { href: '/chinese-zodiac', title: 'All twelve animals', sub: 'The full cycle, Rat to Pig.' },
          { href: '/birth-chart', title: 'Your Western birth chart', sub: 'Sun, Moon and rising from your birth time, free.' },
          { href: '/compatibility', title: 'Sign compatibility', sub: 'How the twelve Western signs get along.' },
        ]} />

        <PrevNext
          prev={{ href: `/chinese-zodiac/${prevAnimal.toLowerCase()}`, label: `The ${prevAnimal}` }}
          next={{ href: `/chinese-zodiac/${nextAnimal.toLowerCase()}`, label: `The ${nextAnimal}` }}
        />
      </div></main>
    </>
  )
}

