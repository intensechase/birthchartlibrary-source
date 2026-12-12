import Head from 'next/head'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import { SIGN_LIST_LOWER as SIGNS } from '@/lib/constants'
import { RISING_SIGN_SQL, getListableCelebrities } from '@/lib/celebrities'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import ListPage, { SignIcon, type ListPerson } from '@/components/redesign/ListPage'

function capitalize(s: string) { return s.charAt(0).toUpperCase() + s.slice(1) }

interface Celebrity {
  name: string
  slug: string
  category: string | null
  image_url: string | null
  moon_sign: string | null
  rising_sign: string | null
}

interface CategorySection {
  key: string
  label: string
  icon: string
  celebrities: Celebrity[]
}

interface Props {
  sign: string
  signName: string
  sections: CategorySection[]
  otherNotable: Celebrity[]
  totalShown: number
  otherSigns: { slug: string; name: string }[]  // Stage 'library': everyone with this Sun sign, as list cards.
  people: ListPerson[]
}

// Category buckets — match how celebrities.category is stored. Order here
// determines section ordering on the page.
const CATEGORY_BUCKETS = [
  { key: 'Actor', label: 'Actors', icon: '🎬' },
  { key: 'Musician', label: 'Musicians', icon: '🎵' },
  { key: 'Athlete', label: 'Athletes', icon: '🏆' },
  { key: 'Entertainer', label: 'Entertainers', icon: '🎤' },
  { key: 'Public Figure', label: 'Public Figures', icon: '🌍' },
  { key: 'Creator', label: 'Creators', icon: '📱' },
  { key: 'Politician', label: 'Politicians', icon: '🏛️' },
  { key: 'Writer', label: 'Writers', icon: '✍️' },
  { key: 'Scientist', label: 'Scientists', icon: '🔬' },
  { key: 'Business', label: 'Business', icon: '💼' },
  { key: 'Model', label: 'Models', icon: '📸' },
  { key: 'Artist', label: 'Artists', icon: '🎨' },
]

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [],
  fallback: 'blocking',
})

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const sign = params?.sign as string
  const signName = capitalize(sign)

  // Quality-bio only (see lib/celebrities.ts) — this used to backfill with
  // template-bio celebrities once a sign ran out of quality ones, which
  // meant every sign page linked to noindexed pages (confirmed live: sun
  // sign has only ~25-37 quality bios on average, well under the old
  // LIMIT 80). Sort by bio_extended length as a fame proxy.
  // Stage 'library': everyone with a written page and this Sun, photo or not.
  if (!SIGNS.includes(sign as (typeof SIGNS)[number])) return { notFound: true }
  const all = await getListableCelebrities<Celebrity>({
    columns: `name, slug, category, image_url, moon_sign, ${RISING_SIGN_SQL}`,
    where: 'sun_sign = $1',
    params: [signName],
    orderBy: "LENGTH(COALESCE(bio_extended, '')) DESC, name ASC",
    requireImage: false,
    browse: true,
  })
  const people: ListPerson[] = all.map(c => {
    const cat = (c.category ?? '').toLowerCase()
    const tags = CATEGORY_BUCKETS.filter(b => cat.includes(b.key.toLowerCase())).map(b => b.key)
    const first = c.category?.split(',')[0].trim()
    const field = first ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase() : null
    const small = [field, c.moon_sign ? `${c.moon_sign} Moon` : null].filter(Boolean).join(', ') || null
    return { name: c.name, slug: c.slug, sun: signName, small, tags }
  })
  return {
    props: { sign, signName, sections: [], otherNotable: [], totalShown: people.length, otherSigns: [], people },
    revalidate: 86400,
  }
}

function RdSign({ sign, signName, people }: { sign: string; signName: string; people: ListPerson[] }) {
  return (
    <ListPage
      crumbs={[{ label: 'Celebrity charts', href: '/celebrity-birth-charts' }, { label: `${signName} Sun` }]}
      title={`Famous ${signName} birth charts`}
      sub={`${people.length} people in the library were born with the Sun in ${signName}. Each chart has a sourced birth date and a written reading. Pick a field to narrow the list.`}
      extra={<Link className="more" href={`/zodiac-signs/${sign}`}>What a {signName} Sun means</Link>}
      filterLabel="Filter by what they do"
      filters={CATEGORY_BUCKETS.map(b => ({ key: b.key, label: b.label.charAt(0) + b.label.slice(1).toLowerCase() }))}
      groups={[{ id: 'everyone', people }]}
      after={(
        <section className="band" aria-labelledby="signs-h">
          <h2 id="signs-h">Other Sun signs</h2>
          <div className="signgrid">
            {SIGN_NAMES.filter(s => s !== signName).map(s => (
              <Link key={s} className="signtile" href={`/celebrity-birth-charts/sign/${s.toLowerCase()}`}><SignIcon sign={s} size={22} />{s}</Link>
            ))}
          </div>
        </section>
      )}
    />
  )
}

export default function SignFilterPage({ sign, signName, sections, otherNotable, totalShown, otherSigns, people }: Props) {

  return (
    <>
      <Head>
        <title>{`${signName} Celebrity Birth Charts | Birth Chart Library`}</title>
        <meta name="description" content={`Explore notable ${signName} celebrities across acting, music, athletics, and more. Sun in ${signName}. See their full natal charts and planetary placements.`} />
        <link rel="canonical" key="canonical" href={`https://birthchartlibrary.com/celebrity-birth-charts/sign/${sign}`} />
      </Head>
      <main className="rdp"><RdSign sign={sign} signName={signName} people={people} /></main>
    </>
  )
}
