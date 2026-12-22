import Head from 'next/head'
import Link from 'next/link'
import { GetStaticProps } from 'next'
import { dbGetGlossary } from '@/lib/interpretations/db'
import { faqSchema, jsonLd } from '@/lib/schema'
import { LearnHero, NextLinks } from '@/components/redesign/Learn'
import { roundedCount } from '@/lib/count-label'
import { ogTopic } from '@/lib/share/og-url'

interface GlossaryItem { term: string; definition: string; link: string | null }
interface Props { glossary: GlossaryItem[] }

export const getStaticProps: GetStaticProps<Props> = async () => {
  const dbTerms = await dbGetGlossary()
  // glossary_terms only (the lib/glossary.ts backup was deleted 12/11): no rows = failed rebuild, last page kept.
  if (!dbTerms.length) throw new Error('glossary_terms is empty')
  const glossary = dbTerms.map(t => ({ term: t.term, definition: t.definition, link: t.link }))
  return { props: { glossary }, revalidate: 86400 }
}

export default function GlossaryPage({ glossary }: Props) {
  const grouped = new Map<string, typeof glossary>()
  for (const term of glossary) {
    const letter = term.term[0].toUpperCase()
    if (!grouped.has(letter)) grouped.set(letter, [])
    grouped.get(letter)!.push(term)
  }

  const letters = Array.from(grouped.keys()).sort()
  const count = roundedCount(glossary.length)

  return (
    <>
      <Head>
        <title>{`Astrology Glossary: ${count} Terms Defined | Birth Chart Library`}</title>
        <meta name="description" content="A complete glossary of astrology terms: aspects, houses, planets, signs, retrogrades, and more. Every term defined in plain English." />
        <meta property="og:image" key="og:image" content={ogTopic('glossary', glossary.length)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(glossary.slice(0, 10).map(t => ({ question: `What is ${t.term}?`, answer: t.definition })))) }} />
      <main className="rdp"><div className="lrn">
        <LearnHero kicker="Learn" title="Glossary">
          <p>Every term you need to read a birth chart, in plain English.</p>
        </LearnHero>

        <nav className="letters" aria-label="Jump to a letter">
          {letters.map(l => <a key={l} href={`#${l}`}>{l}</a>)}
        </nav>

        {letters.map(letter => (
          <section key={letter} id={letter} className="lsec gl">
            <h2>{letter}</h2>
            <dl>
              {grouped.get(letter)!.map(entry => (
                <div key={entry.term} id={entry.term.toLowerCase().replace(/\s+/g, '-')}>
                  <dt>{entry.term}</dt>
                  <dd>
                    {entry.definition}
                    {entry.link ? <> <Link className="go" href={entry.link}>More about {entry.term.toLowerCase()}</Link></> : null}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}

        <NextLinks links={[
          { href: '/birth-chart?ref=glossary', title: 'Your free birth chart', sub: 'See every one of these terms in your own chart.' },
          { href: '/zodiac-signs', title: 'The signs', sub: 'All twelve, one page each.' },
          { href: '/astrology-planets', title: 'The planets', sub: 'What each planet governs.' },
          { href: '/astrology-houses', title: 'The houses', sub: 'The twelve areas of life.' },
        ]} />
      </div></main>
    </>
  )
}
