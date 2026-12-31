// A birth chart without a written profile (lib/library-charts.ts). Readers see it at /celebrity-birth-charts/<slug>; middleware.ts
// sends that address here when there is no profile. Built on each visit, so limits and closing a batch work. ALWAYS noindex, in the page and in the header (owner 12/30).
import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import CelebPage from '@/components/redesign/CelebPage'
import type { CelebView } from '@/lib/redesign/celeb-view'
import { getLibraryPerson } from '@/lib/library-charts'
import { similarPeople, type SimilarPeople } from '@/lib/celebrity-twins'
import { LIBRARY_PATH } from '@/lib/search-hit'
import { libraryView } from '@/lib/library-view'
import { SIGN_ORDER } from '@/lib/interpretations/compatibility-helpers'
import OLD_ADDRESSES from '@/lib/old-chart-addresses.json' // addresses from before 12/30 whose person now has another one
import { isRealCrawler } from '@/lib/crawler'
import { isOwner, siteMayOpen, visitorMayOpen } from '@/lib/library-limits'
import { getClientIp } from '@/lib/request'
import { tally } from '@/lib/tally'
import { julianToGregorian } from '@/lib/julian-date'
import { formatBirthDate } from '@/lib/format-birth'

type Limited = 'visitor' | 'site'
interface ChartProps {
  view: CelebView
  person: { name: string; slug: string; birth_date: string; birth_time: string; birth_city: string }
  dateNote: string | null
  twins: SimilarPeople | null // Similar Big Three
  cardTexts: string // where the card texts load from, at the reader's first touch
}
type Props = ChartProps | { limited: Limited }

export const getServerSideProps: GetServerSideProps<Props> = async ctx => {
  const { params, req, res } = ctx
  res.setHeader('X-Robots-Tag', 'noindex, follow')
  // Not kept by Cloudflare: closing a batch or deleting a record has to take effect at once.
  res.setHeader('Cache-Control', 'private, no-store')
  // Before the limits: a forward opens no chart.
  const moved = Object.hasOwn(OLD_ADDRESSES, String(params?.slug)) ? (OLD_ADDRESSES as Record<string, string>)[String(params?.slug)] : null
  if (moved) return { redirect: { destination: LIBRARY_PATH + moved, permanent: true } }
  const rest = (status: number, limited: Limited) => { res.statusCode = status; res.setHeader('Retry-After', '3600'); return { props: { limited } } }
  const crawler = await isRealCrawler(req)
  if (!crawler && !await visitorMayOpen(getClientIp(req), () => isOwner(ctx))) return rest(429, 'visitor')
  const p = await getLibraryPerson(String(params?.slug ?? ''))
  if (!p) return { notFound: true }
  if (!await siteMayOpen(p.daily_limit, crawler)) return rest(503, 'site')
  void tally(crawler ? 'library_crawl' : 'library_open') // how close each day came to the limit, for /admin/stats
  const { view, v } = await libraryView(p)
  const twins = crawler ? null : await similarPeople(p, view).catch(err => { console.error('[library] similar people not found', err); return null })
  const today = p.calendar === 'j' ? julianToGregorian(p.birth_date) : null
  return {
    props: JSON.parse(JSON.stringify({
      view,
      person: { name: p.name, slug: p.slug, birth_date: p.birth_date, birth_time: p.birth_time, birth_city: p.place },
      twins,
      cardTexts: `/api/card-texts/library/${p.slug}?v=${v}`,
      dateNote: today ? `This date is in the Julian calendar, the one in use there at the time. In today’s calendar it is ${formatBirthDate(today)}.` : null,
    })),
  }
}

// Shown instead of a chart when a limit is reached (lib/library-limits.ts).
function Resting({ limited }: { limited: Limited }) {
  return (
    <main className="max-w-xl mx-auto px-5 py-20 text-center">
      <Head><title>Please try again later</title><meta name="robots" content="noindex,follow" /></Head>
      <h1 className="text-3xl sm:text-4xl mb-4">{limited === 'site' ? 'These charts are resting' : 'That’s a lot of charts'}</h1>
      <p className="text-lg mb-6">{limited === 'site'
        ? 'They’ve been opened more than usual today. Please try again tomorrow.'
        : 'You’ve opened as many as we can show for now. Please try again later.'}</p>
      <p><Link href="/celebrity-birth-charts" className="font-bold underline">See the charts with full profiles</Link></p>
    </main>
  )
}

export default function LibraryChartPage(props: Props) {
  if ('limited' in props) return <Resting limited={props.limited} />
  const { view, person, dateNote, cardTexts, twins } = props
  const sign = (id: string) => view.bodies.find(b => b.id === id)?.sign
  const rising = view.asc == null ? null : SIGN_ORDER[Math.floor(view.asc / 30) % 12]
  const signs = [`${sign('SUN')} Sun`, `${sign('MOON')} Moon`, rising && `${rising} Rising`].filter(Boolean).join(', ')
  const title = `${person.name} Birth Chart: ${signs}`
  return (
    <main className="rdp">
      <Head>
        <title>{title}</title>
        <meta name="description" content={`${title}. Every planet, sign and house, from a recorded birth time.`} />
        <meta name="robots" content="noindex,follow" />
        <link rel="canonical" href={`https://birthchartlibrary.com${LIBRARY_PATH}${person.slug}`} />
        <meta property="og:title" content={title} />
      </Head>
      <CelebPage view={view} celeb={{ ...person, image_proxy: null, photo_credit: null, category: null }} bio=""
        bornSameDay={[]} chartTwins={twins?.people ?? []} twinsLink={twins?.link} couplePairs={[]} chartOnly={{ dateNote }} cardTexts={cardTexts} />
    </main>
  )
}
