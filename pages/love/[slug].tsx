import Head from 'next/head'
import Link from 'next/link'
import { GetStaticPaths, GetStaticProps } from 'next'
import { breadcrumbSchema, faqSchema, articleSchema, jsonLd } from '@/lib/schema'
import { loveArticles, type Article } from '@/lib/content/love'
import { SIGNS } from '@/lib/interpretations/signs'
import { GROUP_COLOR, signIcon } from '@/lib/redesign/astro'
import { Fold, LearnHero, NextLinks } from '@/components/redesign/Learn'
import { COUPLE_ARTICLES } from '@/lib/couple-articles'
import { loveLive } from '@/lib/retired-love'
import { getServedCelebritySlugs } from '@/lib/celebrities'
import { ogTopic } from '@/lib/share/og-url'

// Article slug -> its compare page pair (the compare page links back here).
const COMPARE_OF: Record<string, string> = Object.fromEntries(Object.entries(COUPLE_ARTICLES).map(([pair, a]) => [a.slug, pair]))

// ─── Static generation ────────────────────────────────────────────────────────

export const getStaticPaths: GetStaticPaths = async () => ({
  paths: [...(await loveArticles()).keys()].filter(loveLive).map(slug => ({ params: { slug } })),
  fallback: false,
})

export const getStaticProps: GetStaticProps = async ({ params }) => {
  const slug = params?.slug as string
  const all = await loveArticles()
  const article = all.get(slug)
  if (!article || !loveLive(slug)) return { notFound: true }
  const related = (article.related ?? [])
    .filter(r => all.has(r) && loveLive(r))
    .slice(0, 3)
    .map(r => ({ slug: r, title: all.get(r)!.title }))
  // A couple story links to the two charts compared, when both pages are public
  // (the compare page 404s otherwise). Internal links to the sitemap's 90 compare pages.
  let comparePair: string | null = null
  const pair = COMPARE_OF[slug]
  if (pair) {
    try {
      const served = await getServedCelebritySlugs()
      const i = pair.lastIndexOf('-vs-')
      if (served.has(pair.slice(0, i)) && served.has(pair.slice(i + 4))) comparePair = pair
    } catch { /* no DB: leave the link out */ }
  }
  return { props: { article, slug, comparePair, related }, revalidate: 604800 }
}

// ─── Render ───────────────────────────────────────────────────────────────────

interface PageProps { article: Article; slug: string; comparePair?: string | null; related: { slug: string; title: string }[] }

export default function LoveArticlePage({ article, slug, comparePair, related: relatedArticles }: PageProps) {
  const canonicalUrl = `https://birthchartlibrary.com/love/${slug}`

  return (
    <>
      <Head>
        <title>{`${article.title} | Birth Chart Library`}</title>
        <meta name="description" content={article.description} />
        <link rel="canonical" href={canonicalUrl} key="canonical" />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.description} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="article" />
        <meta property="og:image" key="og:image" content={ogTopic(`love/${slug}`)} />
        <meta property="og:image:width" key="og:image:width" content="1200" />
        <meta property="og:image:height" key="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={article.title} />
        <meta name="twitter:description" content={article.description} />
      </Head>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema([
        { name: 'Home', url: 'https://birthchartlibrary.com' },
        { name: 'Love & Astrology', url: 'https://birthchartlibrary.com/love' },
        { name: article.title, url: canonicalUrl },
      ])) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema({ title: article.title, description: article.description, publishDate: article.publishDate, slug: `love/${slug}`, category: article.category })) }} />
      {article.faqs && article.faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(article.faqs)) }} />
      )}

      {(() => {
        const couple = article.category === 'couple'
        const sd = (s: string) => ({ color: GROUP_COLOR[SIGNS[s]?.element ?? 'Fire'], icon: signIcon(s) })
        const discs = article.sign1 && article.sign2 ? [sd(article.sign1), sd(article.sign2)] : article.sign1 ? sd(article.sign1) : undefined
        const cta = article.compatLink
          ? { href: article.compatLink, title: article.sign1 && article.sign2 ? `${article.sign1} and ${article.sign2}` : `${article.sign1} compatibility`, sub: 'How the two signs get along, in full.' }
          : { href: '/calculators/synastry', title: 'Compare two full charts', sub: 'Sun signs are only the start. Synastry compares every planet.' }
        return (
          <main className="rdp"><div className="lrn">
            <LearnHero crumbs={couple ? [{ label: 'Famous couples', href: '/love/celebrity-couples' }, { label: article.title }] : [{ label: 'Compatibility', href: '/compatibility' }, { label: article.title }]} disc={discs} title={article.title}>
              <p className="meta">{article.readTime}</p>
            </LearnHero>
            <article className="art">
              {article.intro ? <p>{article.intro}</p> : null}
              {article.sections.map((section, i) => (
                <div key={i}>
                  {section.heading ? <h2>{section.heading}</h2> : null}
                  {section.paragraphs?.map((p, j) => <p key={j}>{p}</p>)}
                  {section.bullets?.length ? <ul>{section.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul> : null}
                  {section.signBullets?.length ? <ul>{section.signBullets.map((b, j) => <li key={j}><b>{b.sign}:</b> {b.text}</li>)}</ul> : null}
                  {section.callout ? <blockquote>{section.callout}</blockquote> : null}
                </div>
              ))}
            </article>
            {article.faqs?.length ? (
              <section className="lsec">
                <h2>Common questions</h2>
                {article.faqs.map(f => <Fold key={f.question} title={f.question}><p>{f.answer}</p></Fold>)}
              </section>
            ) : null}
            <div className="nexts cta">
              {comparePair ? <Link className="nx" href={`/celebrity-birth-charts/compare/${comparePair}`}><b>How their two charts meet</b><small>Every planet in one chart against the other, and how well the two match.</small></Link> : null}
              <Link className="nx" href={cta.href}><b>{cta.title}</b><small>{cta.sub}</small></Link>
            </div>
            <NextLinks title="Related" links={relatedArticles.map(r => ({ href: `/love/${r.slug}`, title: r.title }))} />
          </div></main>
        )
      })()}
    </>
  )
}
