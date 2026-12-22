import Head from 'next/head'
import { GetStaticPaths, GetStaticProps } from 'next'
import { ANIMAL_CHAR, compatTiles, ANIMAL_EMOJI, CNY_DATES, CZ_ELEMENT_COLOR, getChineseZodiac, formatCNYStart, formatCNYEnd } from '@/lib/chinese-zodiac'
import { breadcrumbSchema, faqSchema, jsonLd } from '@/lib/schema'
import { NOINDEX_THIN } from '@/lib/thin-pages'
import type { HomePerson } from '@/lib/redesign/home-view'
import { Facts, LearnHero, NextLinks, People, PrevNext, Prose } from '@/components/redesign/Learn'
import { ogTopic } from '@/lib/share/og-url'

interface Celebrity {
  name: string
  slug: string
  image_url: string | null
}

interface Props {
  year: number
  animal: string
  element: string
  traits: string
  strengths: string
  challenges: string
  compatibility: string
  description: string
  elementDesc: string
  cnyStart: string | null
  cnyEnd: string | null
  prevYear: number | null
  nextYear: number | null
  prevAnimal: string | null
  prevElement: string | null
  nextAnimal: string | null
  nextElement: string | null
  celebrities: Celebrity[]
  people: HomePerson[]
}

export const getStaticPaths: GetStaticPaths = async () => {
  const paths = Array.from({ length: 124 }, (_, i) => ({
    params: { year: String(1924 + i) },
  }))
  return { paths, fallback: false }
}

export const getStaticProps: GetStaticProps<Props> = async (context) => {
  const yearStr = context.params?.year as string
  const y = parseInt(yearStr)
  if (isNaN(y) || y < 1924 || y > 2047) {
    return { notFound: true }
  }

  const { animal, element } = getChineseZodiac(y)
  const { czAnimal, czAnimalElement } = await import('@/lib/content/cz-texts')
  const info = await czAnimal(animal)
  if (!info) throw new Error(`cz texts: no animal ${animal}`)
  const elementDesc = await czAnimalElement(animal, element)

  const prevYear = y > 1924 ? y - 1 : null
  const nextYear = y < 2047 ? y + 1 : null
  const prev = prevYear ? getChineseZodiac(prevYear) : null
  const next = nextYear ? getChineseZodiac(nextYear) : null

  // Rebuilt page: people born inside this zodiac year (Chinese New Year to the day
  // before the next one), not the calendar year, which would wrongly include
  // January births from the previous animal.
  const { peopleWhere } = await import('@/lib/redesign/people')
  const s = CNY_DATES[y], e = CNY_DATES[y + 1]
  let people: HomePerson[] = []
  try {
    people = s && e
      ? await peopleWhere('birth_date >= make_date($1, $2, $3) AND birth_date < make_date($4, $5, $6)', [y, s[0], s[1], y + 1, e[0], e[1]])
      : await peopleWhere('EXTRACT(YEAR FROM birth_date)::int = $1', [y])
  } catch { people = [] }
  return {
    props: {
      year: y, animal, element, traits: info.traits, strengths: info.strengths, challenges: info.challenges,
      compatibility: info.compatibility, description: info.description, elementDesc,
      cnyStart: formatCNYStart(y), cnyEnd: formatCNYEnd(y), prevYear, nextYear,
      prevAnimal: prev?.animal ?? null, prevElement: prev?.element ?? null, nextAnimal: next?.animal ?? null, nextElement: next?.element ?? null,
      celebrities: people.map(p => ({ name: p.name, slug: p.slug, image_url: null })), people,
    },
  }
}

export default function YearPage({
  year: y, animal, element, traits, strengths, challenges, compatibility, description, elementDesc,
  cnyStart, cnyEnd, prevYear, nextYear, prevAnimal, prevElement, nextAnimal, nextElement, celebrities, people,
}: Props) {
  const faqs = [
    { question: `What Chinese zodiac animal is ${y}?`, answer: `${y} is the Year of the ${element} ${animal} in the Chinese zodiac.${cnyStart ? ` The Chinese New Year began on ${cnyStart}.` : ''}` },
    { question: `What are the traits of the ${element} ${animal}?`, answer: elementDesc.replace(/\n+/g, ' ').trim() },
    { question: `When does the ${y} Chinese zodiac year start and end?`, answer: cnyStart && cnyEnd ? `The ${element} ${animal} year began on ${cnyStart} and ran through ${cnyEnd}. People born before ${cnyStart} in ${y} belong to the prior zodiac year.` : `${y} is the Year of the ${element} ${animal}.` },
    ...(celebrities.length > 0 ? [{ question: `Who are famous people born in ${y}?`, answer: `Notable people born in ${y} include ${celebrities.slice(0, 6).map(c => c.name).join(', ')}.` }] : []),
  ]

  return (
    <>
      <Head>
        <title>{`${y}: Year of the ${element} ${animal}, Chinese Zodiac Traits & Compatibility`}</title>
        {NOINDEX_THIN.chineseZodiacYear && <meta name="robots" content="noindex,follow" />}
        <meta name="description" content={`${y} is the Year of the ${element} ${animal}${cnyStart ? ` (Chinese New Year: ${cnyStart})` : ''}. Personality traits, compatibility, and famous ${element} ${animal}s born this year.`} />
        <meta property="og:title" content={`${y} Chinese Zodiac: Year of the ${element} ${animal}`} />
        <meta property="og:description" content={`${y} is the Year of the ${element} ${animal}${cnyStart ? ` (Chinese New Year: ${cnyStart})` : ''}. Personality traits, compatibility, and famous ${element} ${animal}s.`} />
        <meta property="og:image" key="og:image" content={ogTopic(`chinese-year/${y}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Chinese Zodiac', url: 'https://birthchartlibrary.com/chinese-zodiac' },
        { name: `The ${animal}`, url: `https://birthchartlibrary.com/chinese-zodiac/${animal.toLowerCase()}` },
        { name: String(y), url: `https://birthchartlibrary.com/chinese-zodiac/year/${y}` },
      ])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faqs)) }} />
      <main className="rdp"><div className="lrn">
        <LearnHero
          crumbs={[{ label: 'Chinese zodiac', href: '/chinese-zodiac' }, { label: animal, href: `/chinese-zodiac/${animal.toLowerCase()}` }, { label: String(y) }]}
          disc={{ color: CZ_ELEMENT_COLOR[element] ?? '#C3CBFF', text: ANIMAL_CHAR[animal] }}
          kicker="Chinese zodiac"
          title={`${y}: Year of the ${element} ${animal}`}
        >
          <p>
            {cnyStart
              ? `If you were born ${cnyEnd ? `between ${cnyStart} and ${cnyEnd}` : `on or after ${cnyStart}`}, your Chinese zodiac sign is the ${element} ${animal}.${prevAnimal && prevElement ? ` Born earlier in ${y}? You belong to the ${prevElement} ${prevAnimal} year instead.` : ''}`
              : `If you were born in ${y}, your Chinese zodiac sign is the ${element} ${animal}, the ${element.toLowerCase()} version of the ${animal} that comes around once every sixty years.`}
          </p>
          <p>{element} {animal}s tend to be {traits.toLowerCase()}.</p>
        </LearnHero>

        <Facts items={[
          { label: 'Animal', value: animal, href: `/chinese-zodiac/${animal.toLowerCase()}` },
          { label: 'Element', value: element },
          ...(cnyStart ? [{ label: 'Year starts', value: cnyStart }] : []),
          ...(cnyEnd ? [{ label: 'Year ends', value: cnyEnd }] : []),
          ...compatTiles(compatibility),
        ]} />

        <Prose title={`The ${animal}`} text={description}>
          <p><b>Strengths:</b> {strengths}.</p>
          <p><b>Challenges:</b> {challenges}.</p>
        </Prose>
        <Prose title={`The ${element} ${animal}`} text={elementDesc} />

        <People
          title={`Famous ${element} ${animal}s`}
          lede={cnyStart && cnyEnd ? `Born between ${cnyStart} and ${cnyEnd}.` : `Born in ${y}.`}
          people={people}
        />

        <NextLinks links={[
          { href: `/chinese-zodiac/${animal.toLowerCase()}`, title: `More about the ${animal}`, sub: `Every ${animal} year and what changes with each element.` },
          { href: '/calculators/chinese-zodiac', title: 'Find another year', sub: 'Your animal and element from any birth date.' },
          { href: '/birth-chart', title: 'Your Western birth chart', sub: 'Sun, Moon and rising from your birth time, free.' },
          { href: '/chinese-zodiac', title: 'All twelve animals', sub: 'The full cycle, Rat to Pig.' },
        ]} />

        <PrevNext
          prev={prevYear && prevAnimal && prevElement ? { href: `/chinese-zodiac/year/${prevYear}`, label: `${prevYear}, ${prevElement} ${prevAnimal}` } : null}
          next={nextYear && nextAnimal && nextElement ? { href: `/chinese-zodiac/year/${nextYear}`, label: `${nextYear}, ${nextElement} ${nextAnimal}` } : null}
        />
      </div></main>
    </>
  )
}

