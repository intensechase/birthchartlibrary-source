import Link from 'next/link'
import type { ChartCoverage } from '@/lib/celebrities'
import { RATING_MEANINGS } from '@/lib/birth-time-source'
import { TextPage } from '@/components/redesign/Learn'

const headingClass = 'font-display text-2xl tracking-wide text-slate-800 dark:text-slate-100 mb-3'
const linkClass = 'underline hover:text-slate-800 dark:hover:text-slate-100 transition-colors'

function CoverageRow({ label, detail, count, total, fill }: { label: string; detail: string; count: number; total: number; fill: string }) {
  const share = total ? (count / total) * 100 : 0
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-medium text-slate-800 dark:text-slate-100">{label}</span>
        <span className="tabular-nums text-slate-500 dark:text-slate-400">{count}</span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
        <div className={`h-2 rounded-full ${fill}`} style={{ width: `${share}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  )
}

export default function MethodContent({ coverage, libraryCharts }: { coverage: ChartCoverage; libraryCharts: number }) {
  return (
    <TextPage title="How charts are made" lead={<>A birth chart is only as good as the birth time behind it, and a lot of what gets repeated online has no traceable
        source. This page shows where our data comes from, how much of it has been checked, and what we&apos;ve had to fix.</>}>

      <section className="mb-12" aria-labelledby="coverage">
        <h2 id="coverage" className={headingClass}>Our featured charts, today</h2>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
          These counts cover the {coverage.total} celebrity charts we feature and come straight from our database.
        </p>
        <div className="space-y-4">
          <CoverageRow label="Rated AA" detail={`Astro-Databank: ${RATING_MEANINGS.AA}.`} count={coverage.AA} total={coverage.total} fill="bg-emerald-600 dark:bg-emerald-500" />
          <CoverageRow label="Rated A" detail={`Astro-Databank: ${RATING_MEANINGS.A}.`} count={coverage.A} total={coverage.total} fill="bg-emerald-500 dark:bg-emerald-400" />
          <CoverageRow label="Rated B" detail={`Astro-Databank: ${RATING_MEANINGS.B}.`} count={coverage.B} total={coverage.total} fill="bg-emerald-400 dark:bg-emerald-300" />
          {coverage.caution ? <CoverageRow label="Rated C or DD" detail="The source is unknown, the time was adjusted, or reports conflict. Treat the Rising sign and houses as a maybe." count={coverage.caution} total={coverage.total} fill="bg-amber-400 dark:bg-amber-300" /> : null}
          <CoverageRow label="Birth time, not yet verified" detail="We show a time but haven't recorded its source. These pages say so, and we're working through them." count={coverage.unverified} total={coverage.total} fill="bg-amber-500 dark:bg-amber-400" />
          <CoverageRow label="No birth time" detail="These pages show only what held from midnight to midnight that day. The rising sign and houses are left out, and a planet that changed sign that day is shown as either sign." count={coverage.noTime} total={coverage.total} fill="bg-slate-400 dark:bg-slate-500" />
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-5">
          <Link href="/celebrity-birth-charts/rated-birth-times" className={linkClass}>Browse the charts with a rated birth time</Link>
        </p>
        {/* Charts without a written profile (owner 12/30): shown only while some are open. */}
        {libraryCharts ? (
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-5">
            The library also has {libraryCharts.toLocaleString('en-US')} more birth {libraryCharts === 1 ? 'chart' : 'charts'} without a written profile, which you can find by
            searching for a name or a birthday. Every one has a birth time rated AA by Astro-Databank, and links to its entry there.
            Not everyone is here. We add people who have a reliable birth record and a public life of their own, and we leave some out for privacy.
          </p>
        ) : null}
      </section>

      <div className="space-y-10 text-slate-600 dark:text-slate-300 leading-relaxed">
        <section>
          <h2 className={headingClass}>Where birth data comes from</h2>
          <p>
            Most of our rated birth data comes from{' '}
            <a href="https://www.astro.com/astro-databank/Main_Page" target="_blank" rel="noopener noreferrer" className={linkClass}>Astro-Databank</a>,
            the archive kept by Astrodienst, which rates each birth time by its source using the Rodden rating system. We use its
            data under a license. We only take AA, A and B times from it; its handbook calls AA times, from a birth record, the most reliable
            for research, and rated pages here link to their entry, with the name of the person who collected it, so you can check it yourself.
          </p>
          <p className="mt-3">
            Not everything has been through that process, which is why the counts above include times we haven&apos;t verified.
            We used to publish tens of thousands more celebrity pages that had a chart but only templated text. In November 2026
            we took those down. {libraryCharts
              ? 'Now a person comes back in one of two ways: with a researched bio, or as a birth chart alone, worked out again from the licensed record. We don’t ask search engines to list the charts that have no bio.'
              : 'A person comes back only once they have a researched bio.'}
          </p>
          {libraryCharts ? <p className="mt-3">
            If a chart is about you and you would like it corrected or removed, write to{' '}
            <a href="mailto:librarian@birthchartlibrary.com" className={linkClass}>librarian@birthchartlibrary.com</a>. We remove it if you ask.
          </p> : null}
        </section>

        <section>
          <h2 className={headingClass}>How a chart is calculated</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Positions:</strong> Swiss Ephemeris software, using its
              built-in Moshier ephemeris. Its authors state a precision better than 0.1 arcseconds for planets and about 3 arcseconds for the Moon.
            </li>
            {libraryCharts ? <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Old dates:</strong> some births were recorded in the
              Julian calendar, used in Europe before today&apos;s calendar and in some countries into the 1900s. Those charts are worked out from the
              actual day, and the page gives the date in both calendars.
            </li> : null}
            <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Source code:</strong> because the site uses the Swiss
              Ephemeris under the GNU AGPL, all of its code is public, including every part that calculates a chart (the{' '}
              <code>lib/swisseph</code> folder and the scripts that work out the celebrity charts):{' '}
              <a className="underline" href="https://github.com/intensechase/birthchartlibrary-source" target="_blank" rel="noopener noreferrer">birthchartlibrary-source on GitHub</a>.
            </li>
            <li><strong className="font-medium text-slate-800 dark:text-slate-100">Zodiac:</strong> tropical.</li>
            <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Houses:</strong> Placidus. It can&apos;t be calculated at very
              high latitudes, so those charts use Whole Sign houses.
            </li>
            <li><strong className="font-medium text-slate-800 dark:text-slate-100">Points:</strong> true North Node and mean Black Moon Lilith.</li>
            <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Time zones:</strong> looked up from the birthplace. Older
              records can be tricky, because a modern time zone database may not match what a town actually observed that year. We&apos;ve
              corrected charts for this, as listed below.
            </li>
          </ul>
        </section>

        <section id="sources">
          <h2 className={headingClass}>Where the readings come from</h2>
          <p className="mb-3">
            The library is built on William Lilly&apos;s <em>Christian Astrology</em> (1647), one of the first great astrology
            textbooks written in English. Rulerships, dignities, house meanings and the Part of Fortune follow Lilly unless a page
            says otherwise. The book has long been out of copyright, so we read it directly and check our pages against it by
            book and chapter. On most pages it is simply called traditional astrology; Lilly is named where we quote him.
          </p>
          <p>
            Lilly wrote before Uranus (found in 1781), Neptune (1846), Pluto (1930) and Chiron (1977) were known. For those, and
            for the modern rulers of Scorpio, Aquarius and Pisces, the library gives the view of modern astrologers and labels it
            as modern. The readings are written fresh in the library&apos;s own voice; no text is taken from other astrology sites.
          </p>
        </section>

        <section>
          <h2 className={headingClass}>How bios are written</h2>
          <p>
            Featured bios start from each person&apos;s calculated chart and public biography, and follow a written style guide. Drafts go
            through automated checks and a fact-check before publishing, and the site&apos;s owner spot-checks them on the live site.
            Mistakes can still get through, so please{' '}
            <Link href="/contact" className={linkClass}>tell us</Link> if you find one.
          </p>
        </section>

        <section>
          <h2 className={headingClass}>What astrology can and can&apos;t tell you</h2>
          <p>
            Astrology is a symbolic tradition, not a science, and a chart doesn&apos;t explain or predict what a person does. When we say a
            birth time is accurate, we mean its record is reliable. That says nothing about whether the interpretation is true, so we
            suggest treating our readings as a way to reflect, and never as advice for medical, legal or financial decisions.
          </p>
        </section>

        <section>
          <h2 className={headingClass}>Photos</h2>
          <p>
            Celebrity photos come from Wikimedia Commons. Each one is credited to its author with its license under the photo, and
            the <Link href="/photo-credits" className={linkClass}>photo credits page</Link> lists them all. We remove a photo if it
            is deleted from Commons.
          </p>
        </section>

        <section>
          <h2 className={headingClass}>Corrections</h2>
          <dl className="space-y-3">
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Oct 15, 2026</dt>
              <dd>1,236 charts had been drawn for noon instead of the stored birth time. All were recalculated.</dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Oct 16, 2026</dt>
              <dd>
                Time zones for US summer births before 1967 were audited. Charts including Bill Clinton, George Clooney and Malcolm X
                were recalculated after a modern time zone rule had been applied to them by mistake.
              </dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Nov 6, 2026</dt>
              <dd>Every chart page with a birth time began showing where that time came from, or saying that it isn&apos;t verified yet.</dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Nov 10, 2026</dt>
              <dd>
                About 53,000 celebrity pages that had only templated text were taken down. Photos now credit their author and license,
                and five photos that had been deleted from Wikimedia Commons were removed.
              </dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Nov 24, 2026</dt>
              <dd>Until November 2026 we showed true Lilith where this page said mean Lilith. Charts, including saved ones, now use mean Lilith.</dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Dec 30, 2026</dt>
              <dd>
                Added birth charts for about 38,000 people who don&apos;t have a written profile here. Each uses a birth time rated AA by Astro-Databank
                and links to its entry there.
              </dd>
            </div>
          </dl>
          <p className="mt-4">
            Found something wrong? <Link href="/contact" className={linkClass}>Send us a correction</Link>. It helps to include a source.
          </p>
        </section>
      </div>
    </TextPage>
  )
}
