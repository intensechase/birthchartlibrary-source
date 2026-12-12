import type { GetStaticProps } from 'next'
import Head from 'next/head'
import Link from 'next/link'
import { query } from '@/lib/db'
import { bookCoverUrl } from '@/lib/book-cover'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'

// Books by where a reader is in the learning path (review 12/7, docs/site/5-review-log.md fix 4).
// Book rows live in the DB (reading_room_books; admin at /admin/reading-room). Descriptions are
// ours and say what a book is, never who else praises it.

interface Book {
  id: number
  title: string
  author: string
  description: string
  amazon_url: string
  category: string
}

interface Group { key: string; title: string; lede: string; books: Book[] }
interface Props { groups: Group[] }

const isBirthdayBook = (b: Book) => /birthday|born on/i.test(b.title)

export const getStaticProps: GetStaticProps<Props> = async () => {
  const all = await query<Book>(
    `SELECT id, title, author, description, amazon_url, category
     FROM reading_room_books WHERE active = true ORDER BY sort_order ASC, created_at DESC`
  )
  const by = (f: (b: Book) => boolean) => all.filter(f)
  const groups: Group[] = [
    { key: 'start', title: 'Start here', lede: 'First books, for the Basics and Building blocks levels of the path.', books: by(b => b.category === 'beginner' && !isBirthdayBook(b)) },
    { key: 'deeper', title: 'Going deeper', lede: 'For when the basics feel familiar: technique, aspects and the traditional approach.', books: by(b => b.category === 'intermediate') },
    { key: 'reference', title: 'Reference and history', lede: 'Big books to read slowly or keep for looking things up.', books: by(b => b.category === 'advanced') },
    { key: 'tools', title: 'Journals and tools', lede: 'Companions for tracking your own chart.', books: by(b => b.category === 'tools') },
    { key: 'birthdays', title: 'Birthday books', lede: 'For fun: a profile for every day of the year.', books: by(isBirthdayBook) },
  ].filter(g => g.books.length > 0)
  return { props: { groups }, revalidate: 86400 }
}

export default function ReadingRoom({ groups }: Props) {
  return (
    <>
      <Head>
        <title>Astrology Books Worth Reading | Birth Chart Library</title>
        <meta name="description" content="Astrology books by level, from first books to traditional technique and history, with a plain note on what each one is." />
        <link rel="canonical" key="canonical" href="https://birthchartlibrary.com/reading-room" />
      </Head>
      <main className="rdp"><div className="lrn">
        <LearnHero crumbs={[{ label: 'Learn', href: '/start' }, { label: 'Reading room' }]} title="The reading room">
          <p>Books that go further than the lessons, grouped by where you are in the learning path.</p>
        </LearnHero>

        <section className="lsec" id="lilly">
          <h2>The old source behind the lessons</h2>
          <p>
            The site&apos;s lessons lean on William Lilly&apos;s <em>Christian Astrology</em> (1647), one of the first astrology
            textbooks written in English. It is where the rulerships, dignities and house meanings on these pages come from,
            and since it is long out of copyright, many free scans and modern reprints exist. <Link href="/method">How charts are made</Link> explains the rest of our sources.
          </p>
        </section>

        {groups.map(g => (
          <section key={g.key} className="lsec" id={g.key}>
            <h2>{g.title}</h2>
            <p className="lede">{g.lede}</p>
            <div className="books">
              {g.books.map(b => (
                <a key={b.id} className="bk" href={b.amazon_url} target="_blank" rel="noopener noreferrer nofollow sponsored">
                  {bookCoverUrl(b.amazon_url) ? <img src={bookCoverUrl(b.amazon_url)!} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} onLoad={e => { if (e.currentTarget.naturalWidth <= 1) e.currentTarget.style.display = 'none' }} /> : null}
                  <span><b>{b.title}</b><small>by {b.author}</small><span className="bl">{b.description}</span></span>
                </a>
              ))}
            </div>
          </section>
        ))}

        <p className="disclose">As an Amazon Associate, Birth Chart Library earns from qualifying purchases. Book links open Amazon.</p>

        <NextLinks links={[
          { href: '/start#path', title: 'The learning path', sub: 'The free lessons, in order, from your first chart to timing.' },
          { href: '/glossary', title: 'Glossary', sub: 'Every term the books and lessons use, in a line each.' },
        ]} />
      </div></main>
    </>
  )
}
