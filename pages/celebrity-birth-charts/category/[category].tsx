import Head from 'next/head'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import { getListableCelebrities } from '@/lib/celebrities'
import { SIGN_NAMES } from '@/lib/redesign/astro'
import ListPage, { SignIcon, type ListPerson } from '@/components/redesign/ListPage'

const CATEGORIES = [
  { slug: 'actor', label: 'Actors', icon: '🎬' },
  { slug: 'musician', label: 'Musicians', icon: '🎵' },
  { slug: 'athlete', label: 'Athletes', icon: '🏆' },
  { slug: 'entertainer', label: 'Entertainers', icon: '🎤' },
  { slug: 'public-figure', label: 'Public Figures', icon: '🌍' },
  { slug: 'creator', label: 'Creators', icon: '📱' },
  { slug: 'politician', label: 'Politicians', icon: '🏛️' },
  { slug: 'writer', label: 'Writers', icon: '✍️' },
  { slug: 'scientist', label: 'Scientists', icon: '🔬' },
  { slug: 'business', label: 'Business', icon: '💼' },
  { slug: 'model', label: 'Models', icon: '📸' },
  { slug: 'artist', label: 'Artists', icon: '🎨' },
]

function slugToDbCategory(slug: string): string {
  return slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

interface Celebrity {
  name: string
  slug: string
  sun_sign: string | null
  image_url: string | null
  category: string | null
}

interface Props {
  categorySlug: string
  categoryLabel: string
  categoryIcon: string
  celebrities: Celebrity[]
  // Stage 'library': everyone on the shelf, as list cards.
  people: ListPerson[]
}

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [],
  fallback: 'blocking',
})

export const getStaticProps: GetStaticProps<Props> = async ({ params }) => {
  const categorySlug = params?.category as string
  const catInfo = CATEGORIES.find(c => c.slug === categorySlug)
  if (!catInfo) return { notFound: true }

  const dbCategory = slugToDbCategory(categorySlug)

  // Match celebrities whose category contains this category (handles dual/triple categories).
  // Quality-bio only (see lib/celebrities.ts) — this used to backfill with
  // template-bio celebrities to pad out to 36, which meant categories with
  // few quality bios (Writer: 3, Scientist: 2) linked mostly to noindexed
  // pages. Categories with fewer than 36 quality bios now just show fewer
  // results rather than backfilling with noindexed links. LIMIT 36 still
  // keeps the page payload bounded for well-stocked categories (Actor,
  // Musician, Athlete all clear 36 quality bios on their own).
  // Stage 'library': the whole shelf, photo or not (cards fall back to initials),
  // so the count matches the shelf on the home and library pages.
  const rows = await getListableCelebrities<Celebrity>({
    columns: 'name, slug, sun_sign, image_url, category',
    where: 'category ILIKE $1',
    params: [`%${dbCategory}%`],
    orderBy: "LENGTH(COALESCE(bio_extended, '')) DESC, name ASC",
    requireImage: false,
    browse: true,
  })
  const people: ListPerson[] = rows.map(c => ({
    name: c.name, slug: c.slug, sun: c.sun_sign,
    small: c.sun_sign ? `${c.sun_sign} Sun` : 'Sun changed sign that day',
    tags: [c.sun_sign ?? 'either'],
  }))
  return {
    props: { categorySlug, categoryLabel: catInfo.label, categoryIcon: catInfo.icon, celebrities: rows, people },
    revalidate: 86400,
  }
}

// No birth time, and the Sun changed sign that day.
const EITHER = 'Born as the Sun changed signs'

function RdCategory({ categorySlug, categoryLabel, people }: { categorySlug: string; categoryLabel: string; people: ListPerson[] }) {
  const lower = categoryLabel.toLowerCase()
  return (
    <ListPage
      crumbs={[{ label: 'Celebrity charts', href: '/celebrity-birth-charts' }, { label: categoryLabel.charAt(0) + categoryLabel.slice(1).toLowerCase() }]}
      title={`Birth charts of famous ${lower}`}
      sub={`${people.length} ${people.length === 1 ? 'chart' : 'charts'} on this shelf, each with a sourced birth date and a written reading. Pick a Sun sign to narrow the list.`}
      filterLabel="Filter by Sun sign"
      filters={[...SIGN_NAMES.map(s => ({ key: s, label: s, sign: s })), { key: 'either', label: 'Sun changed sign' }]}
      groups={[{ id: 'everyone', people }]}
      after={(
        <>
          <section className="band" aria-labelledby="shelves-h">
            <h2 id="shelves-h">Other shelves</h2>
            <div className="signgrid">
              {CATEGORIES.filter(c => c.slug !== categorySlug).map(c => (
                <Link key={c.slug} className="signtile" href={`/celebrity-birth-charts/category/${c.slug}`}>{c.label.charAt(0) + c.label.slice(1).toLowerCase()}</Link>
              ))}
            </div>
          </section>
          <section className="band" aria-labelledby="signs-h">
            <h2 id="signs-h">Browse by Sun sign</h2>
            <div className="signgrid">
              {SIGN_NAMES.map(s => (
                <Link key={s} className="signtile" href={`/celebrity-birth-charts/sign/${s.toLowerCase()}`}><SignIcon sign={s} size={22} />{s}</Link>
              ))}
            </div>
          </section>
        </>
      )}
    />
  )
}

export default function CategoryFilterPage({ categorySlug, categoryLabel, categoryIcon, celebrities, people }: Props) {
  // Group by sun sign for a nice breakdown
  const signGroups: Record<string, Celebrity[]> = {}
  for (const c of celebrities) {
    const sign = c.sun_sign || EITHER
    if (!signGroups[sign]) signGroups[sign] = []
    signGroups[sign].push(c)
  }

  return (
    <>
      <Head>
        <title>{`Famous ${categoryLabel} Birth Charts | Birth Chart Library`}</title>
        <meta name="description" content={`Explore birth charts of ${celebrities.length} famous ${categoryLabel.toLowerCase()}. See their sun signs, full natal charts, and planetary placements.`} />
        <link rel="canonical" key="canonical" href={`https://birthchartlibrary.com/celebrity-birth-charts/category/${categorySlug}`} />
      </Head>
      <main className="rdp"><RdCategory categorySlug={categorySlug} categoryLabel={categoryLabel} people={people} /></main>
    </>
  )
}
