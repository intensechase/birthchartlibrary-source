import Link from 'next/link'
import type { ChartCoverage } from '@/lib/celebrities'
import { RATING_MEANINGS } from '@/lib/birth-time-source'
import { librarySize } from '@/lib/count-label'
import { TextPage } from '@/components/redesign/Learn'

const headingClass = 'font-display text-2xl tracking-wide text-slate-800 dark:text-slate-100 mb-3'
const linkClass = 'underline hover:text-slate-800 dark:hover:text-slate-100 transition-colors'

const n = (x: number) => x.toLocaleString('en-US')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const JUMPS = [['counts', 'The numbers'], ['times', 'Birth times'], ['calculated', 'Calculations'], ['sources', 'Readings and bios'], ['science', 'What astrology can tell you'], ['corrections', 'Corrections']]

// Every count and every sentence about ratings follows the database (owner 12/30): AA, A, and B once those charts open.
export default function MethodContent({ coverage, library }: { coverage: ChartCoverage; library: { AA: number; A: number; B: number } }) {
  const open = library.AA + library.A + library.B, total = open + coverage.total
  const rows: { label: string; detail: string; library: number; written: number }[] = [
    { label: 'AA', detail: `${cap(RATING_MEANINGS.AA)}.`, library: library.AA, written: coverage.AA },
    { label: 'A', detail: `${cap(RATING_MEANINGS.A)}.`, library: library.A, written: coverage.A },
    { label: 'B', detail: `${cap(RATING_MEANINGS.B)}.`, library: library.B, written: coverage.B },
    { label: 'C or DD', detail: 'The source is unknown, the time was adjusted, or reports conflict. Treat the rising sign and houses as a maybe.', library: 0, written: coverage.caution },
    { label: 'Not yet verified', detail: 'We show a time but haven’t recorded its source. These pages say so.', library: 0, written: coverage.unverified },
    { label: 'No birth time', detail: 'We leave out the rising sign and houses. If a planet changed sign that day, we show both signs.', library: 0, written: coverage.noTime },
  ].filter(r => r.library + r.written > 0)
  return (
    <TextPage title="How charts are made" lead={open
      ? <>This library has more than {librarySize(total)} birth charts. Of those, {n(library.AA + coverage.AA)} use a birth time from a birth record, the most reliable kind. Here is where our data comes from, and what we&apos;ve had to fix.</>
      : <>A birth chart is only as good as the birth time behind it. Here is where our data comes from, how much of it has been checked, and what we&apos;ve had to fix.</>}>

      <nav aria-label="On this page" className="flex flex-wrap gap-x-5 gap-y-2 mb-10 text-sm">
        {JUMPS.map(([id, label]) => <a key={id} href={`#${id}`} className={linkClass}>{label}</a>)}
      </nav>

      <div className="space-y-10 text-slate-600 dark:text-slate-300 leading-relaxed">
        <section aria-labelledby="counts">
          <h2 id="counts" className={headingClass}>The whole library, by birth time</h2>
          <p className="mb-4">
            The letters are Astro-Databank&apos;s ratings for where a birth time came from. {open ? 'A library chart is a birth chart alone. A written profile also has a bio. ' : ''}These counts come straight from our database.
          </p>
          <table>
            <thead><tr><th scope="col">Rating</th>{open ? <th scope="col" style={{ textAlign: 'right' }}>Library charts</th> : null}<th scope="col" style={{ textAlign: 'right' }}>Written profiles</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.label}>
                  <th scope="row" style={{ fontWeight: 400 }}><b>{r.label}</b><br /><small>{r.detail}</small></th>
                  {open ? <td className="tabular-nums align-top" style={{ textAlign: 'right' }}>{r.library ? n(r.library) : 'None'}</td> : null}
                  <td className="tabular-nums align-top" style={{ textAlign: 'right' }}>{r.written ? n(r.written) : 'None'}</td>
                </tr>
              ))}
              <tr><th scope="row">Total</th>{open ? <td className="tabular-nums" style={{ textAlign: 'right' }}><b>{n(open)}</b></td> : null}<td className="tabular-nums" style={{ textAlign: 'right' }}><b>{n(coverage.total)}</b></td></tr>
            </tbody>
          </table>
          <p>
            {open ? <>To find a library chart, search for a name or a birthday. You can also </> : <>You can </>}
            <Link href="/celebrity-birth-charts/rated-birth-times" className={linkClass}>browse the written profiles with a rated birth time</Link>.
          </p>
        </section>

        <section id="times">
          <h2 className={headingClass}>Where birth times come from</h2>
          <p>
            Our rated birth times come from{' '}
            <a href="https://www.astro.com/astro-databank/Main_Page" target="_blank" rel="noopener noreferrer" className={linkClass}>Astro-Databank</a>,
            the archive kept by Astrodienst, which rates each time by its source using the Rodden rating system. We use its data under a license.
            Its handbook calls AA times, from a birth record, the most reliable for research. Rated pages here link to their entry, with the
            name of the person who collected it, so you can check it yourself.
          </p>
          {open ? <>
            <p className="mt-3">
              {library.B
                ? <>A library chart needs a time rated AA, A, or B. Each chart shows its rating, and we don&apos;t add new charts rated C or DD.</>
                : <>A library chart needs a time rated {library.A ? 'AA or A' : 'AA'}. {library.A ? 'We use a B time' : 'We use an A or B time'} only with a written profile, where there is room to
                  explain it, and we don&apos;t add new charts rated C or DD.</>}
            </p>
            <p className="mt-3">
              Not everyone is here. We add people who have {library.A ? 'a reliable birth time' : 'a reliable birth record'} and a public life of their own, and we leave some out for privacy.
              We don&apos;t ask search engines to list the charts that have no bio. If a chart is about you and you would like it corrected or removed, write to{' '}
              <a href="mailto:librarian@birthchartlibrary.com" className={linkClass}>librarian@birthchartlibrary.com</a>. We remove it if you ask.
            </p>
          </> : null}
        </section>

        <section id="calculated">
          <h2 className={headingClass}>How a chart is calculated</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Positions:</strong> Swiss Ephemeris software, using its
              built-in Moshier ephemeris. Its authors state a precision better than 0.1 arcseconds for planets and about 3 arcseconds for the Moon.
            </li>
            {open ? <li>
              <strong className="font-medium text-slate-800 dark:text-slate-100">Old dates:</strong> some births were recorded in the
              Julian calendar, used in Europe before today&apos;s calendar and in some countries into the 1900s. Those charts are worked out from the
              actual day, and the page gives the date in both calendars.
            </li> : null}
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
          <h2 className={headingClass}>Where the readings and bios come from</h2>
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
          <p className="mt-3">
            Featured bios start from each person&apos;s calculated chart and public biography, and follow a written style guide. Drafts go
            through automated checks and a fact-check before publishing, and the site&apos;s owner spot-checks them on the live site.
            Mistakes can still get through, so please{' '}
            <Link href="/contact" className={linkClass}>tell us</Link> if you find one.
          </p>
        </section>

        <section id="science">
          <h2 className={headingClass}>What astrology can and can&apos;t tell you</h2>
          <p>
            Astrology is a symbolic tradition, not a science, and a chart doesn&apos;t explain or predict what a person does. When we say a
            birth time is accurate, we mean its record is reliable. That says nothing about whether the interpretation is true, so we
            suggest treating our readings as a way to reflect, and never as advice for medical, legal or financial decisions.
          </p>
        </section>

        <section id="corrections">
          <h2 className={headingClass}>Corrections</h2>
          <dl className="space-y-3">
            {library.B ? <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Dec 30, 2026</dt>
              <dd>
                Added birth charts for about 2,600 people whose birth time is rated B, from a biography or autobiography. Before this, a library
                chart needed a time rated AA or A. Birthday lists now show each rating.
              </dd>
            </div> : null}
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Dec 30, 2026</dt>
              <dd>
                Added birth charts for about 46,800 people who don&apos;t have a written profile here. About 38,000 use a birth time rated AA by
                Astro-Databank, from a birth record. About 8,800 use a time rated A, which comes from memory, and their charts say so. Each links to its
                entry there.
              </dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Nov 24, 2026</dt>
              <dd>Until November 2026 we showed true Lilith where this page said mean Lilith. Charts, including saved ones, now use mean Lilith.</dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Nov 10, 2026</dt>
              <dd>
                About 53,000 celebrity pages that had a chart but only templated text were taken down. A person now comes back in one of two ways:
                with a researched bio, or as a birth chart alone, worked out again from the licensed record. Photos now credit their author and license,
                and five photos that had been deleted from Wikimedia Commons were removed.
              </dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Nov 6, 2026</dt>
              <dd>Every chart page with a birth time began showing where that time came from, or saying that it isn&apos;t verified yet.</dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Oct 16, 2026</dt>
              <dd>
                Time zones for US summer births before 1967 were audited. Charts including Bill Clinton, George Clooney and Malcolm X
                were recalculated after a modern time zone rule had been applied to them by mistake.
              </dd>
            </div>
            <div className="grid sm:grid-cols-[7.5rem_1fr] gap-x-4">
              <dt className="text-sm tabular-nums text-slate-500 dark:text-slate-400">Oct 15, 2026</dt>
              <dd>1,236 charts had been drawn for noon instead of the stored birth time. All were recalculated.</dd>
            </div>
          </dl>
          <p className="mt-4">
            Found something wrong? <Link href="/contact" className={linkClass}>Send us a correction</Link>. It helps to include a source.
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
          <h2 className={headingClass}>Source code</h2>
          <p>
            Because the site uses the Swiss
              Ephemeris under the GNU AGPL, all of its code is public, including every part that calculates a chart (the{' '}
              <code>lib/swisseph</code> folder and the scripts that work out the celebrity charts):{' '}
              <a className="underline" href="https://github.com/intensechase/birthchartlibrary-source" target="_blank" rel="noopener noreferrer">birthchartlibrary-source on GitHub</a>.
          </p>
        </section>
      </div>
    </TextPage>
  )
}
